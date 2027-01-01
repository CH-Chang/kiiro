import { createHmac } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { openAs, openSettings, test } from './helpers.js';

const totp = (secret: string, offset: number) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret].map((character) => alphabet.indexOf(character).toString(2).padStart(5, '0')).join('');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + offset));
  const digest = createHmac('sha1', Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)))).update(counter).digest();
  return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
};

const waitForFreshCode = async (page: Page) => {
  const remaining = 30_000 - (Date.now() % 30_000);
  if (remaining < 10_000) await page.waitForTimeout(remaining);
};

const enable = async (page: Page) => {
  await openSettings(page, '安全與隱私');
  await page.getByRole('button', { name: '開啟兩步驟驗證' }).click();
  const setup = page.getByRole('dialog', { name: '開啟兩步驟驗證' });
  await expect(setup.getByRole('img', { name: '驗證器設定條碼' })).toBeVisible();
  const secret = (await setup.locator('code').innerText()).replace(/\s/g, '');
  await waitForFreshCode(page);
  await setup.getByLabel('驗證碼', { exact: true }).fill(totp(secret, -1));
  await setup.getByRole('button', { name: '開啟', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '備用碼' });
  await expect(dialog.getByRole('listitem')).toHaveCount(8);
  const codes = await dialog.getByRole('listitem').allInnerTexts();
  await dialog.getByRole('button', { name: '我已存好' }).click();
  return { secret, codes };
};

const signOut = async (page: Page) => {
  await openSettings(page, '帳號');
  await page.getByRole('button', { name: '登出', exact: true }).click();
  await page.getByRole('button', { name: '使用 Google 登入' }).click();
  await expect(page.getByRole('heading', { name: '兩步驟驗證' })).toBeVisible();
};

test('signs in with a recovery code and turns two-step sign-in off', async ({ page }) => {
  const { secret, codes } = await enable(page);
  await signOut(page);
  await page.getByLabel('驗證碼').fill('AAAA-AAAA-AAAA-AAAA');
  await page.getByRole('button', { name: '驗證', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('備用碼不正確');
  await page.getByLabel('驗證碼').fill(codes[0]);
  await page.getByRole('button', { name: '驗證', exact: true }).click();
  await openSettings(page, '安全與隱私');
  await expect(page.getByText('備用碼還有 7 組')).toBeVisible();

  await page.getByRole('button', { name: '關閉兩步驟驗證' }).click();
  const dialog = page.getByRole('dialog', { name: '關閉兩步驟驗證' });
  await dialog.getByLabel('驗證碼').fill(totp(secret, 0));
  await dialog.getByRole('button', { name: '關閉', exact: true }).last().click();
  await expect(page.getByRole('button', { name: '開啟兩步驟驗證' })).toBeVisible();
});

test('signs in with a passkey', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  const { secret } = await enable(page);
  await page.getByRole('button', { name: '新增 Passkey' }).click();
  const dialog = page.getByRole('dialog', { name: '新增 Passkey' });
  await dialog.getByLabel('名稱').fill('測試筆電');
  await dialog.getByLabel('驗證碼').fill(totp(secret, 0));
  await dialog.getByRole('button', { name: '新增', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Passkey' }).getByText('測試筆電')).toBeVisible();

  await signOut(page);
  await page.getByRole('button', { name: '使用 Passkey' }).click();
  await openSettings(page, '安全與隱私');
  await expect(page.getByText('兩步驟驗證已開啟')).toBeVisible();
  await page.getByRole('button', { name: '關閉兩步驟驗證' }).click();
  await page.getByRole('button', { name: '改用 Passkey 驗證' }).click();
  await expect(page.getByRole('button', { name: '開啟兩步驟驗證' })).toBeVisible();
});

test('signs out every device', async ({ page, browser, user }) => {
  const other = await openAs(browser, user);
  await openSettings(page, '安全與隱私');
  await page.getByRole('button', { name: '登出所有裝置' }).click();
  await page.getByRole('button', { name: '全部登出' }).click();
  await expect(page.getByRole('button', { name: '使用 Google 登入' })).toBeVisible();
  await other.reload();
  await expect(other.getByRole('button', { name: '使用 Google 登入' })).toBeVisible();
});

test('shares a ledger only after the invited person agrees', async ({ page, browser }) => {
  const guestName = `guest${crypto.randomUUID().slice(0, 8)}`;
  const guest = await openAs(browser, guestName);
  await page.goto('/ledgers');
  await page.getByRole('button', { name: '新增帳本' }).click();
  const creating = page.getByRole('dialog');
  await creating.getByLabel('帳本名稱').fill('旅行');
  await creating.getByText('和其他人共用').click();
  await creating.getByRole('button', { name: '儲存' }).click();
  await page.getByRole('button', { name: '邀請成員' }).click();
  await page.getByRole('dialog').getByLabel('Google 帳號 Email').fill(`${guestName}@example.com`);
  await page.getByRole('dialog').getByRole('button', { name: '邀請', exact: true }).click();
  await expect(page.getByText('等待對方同意')).toBeVisible();

  await guest.goto('/ledgers');
  const invitation = guest.getByRole('region', { name: '帳本邀請' });
  await expect(invitation).toContainText('旅行');
  await expect(guest.getByRole('main').getByText('旅行')).toHaveCount(0);
  await invitation.getByRole('button', { name: '加入' }).click();
  await expect(invitation).toHaveCount(0);
  await expect(guest.getByRole('main').getByText('旅行').first()).toBeVisible();
});
