import { expect, test, type Page } from '@playwright/test';
import { fakeGoogle } from './fake-google.js';

const site = 'http://localhost:4174/kiiro';
const server = 'https://kiiro.test';

const connect = async (page: Page, address: string) => {
  await page.getByLabel('伺服器網址').fill(address);
  await page.getByRole('button', { name: '測試並繼續' }).click();
};

test.beforeEach(async ({ page }) => {
  await fakeGoogle(page, `user${crypto.randomUUID().slice(0, 8)}`);
  await page.route(`${server}/**`, async (route) => {
    const url = route.request().url().replace(server, 'http://localhost:4173');
    await route.fulfill({ response: await route.fetch({ url }) });
  });
  await page.goto(`${site}/`);
  await expect(page.getByRole('heading', { name: /帳要記在哪裡/ })).toBeVisible();
});

test('connects to a server on another origin and keeps the session', async ({ page }) => {
  await connect(page, 'kiiro.test/api');
  await page.getByRole('button', { name: '使用 Google 登入' }).click();
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();
  await expect(page).toHaveURL(`${site}/calendar`);

  await page.goto(`${site}/cards`);
  await expect(page.getByRole('heading', { name: '我的卡片' })).toBeVisible();

  await page.goto(`${site}/settings/account`);
  await page.getByRole('button', { name: '登出並更換連線方式' }).click();
  await expect(page.getByRole('heading', { name: /帳要記在哪裡/ })).toBeVisible();
});

test('rejects insecure addresses and other websites', async ({ page }) => {
  await connect(page, 'http://kiiro.test');
  await expect(page.getByText(/只能連線到 https 網址/)).toBeVisible();

  await page.route('https://other.test/**', (route) =>
    route.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  await connect(page, 'other.test');
  await expect(page.getByText('這個網址不是 KIIRO 伺服器')).toBeVisible();
});

test('offers only Google Drive after choosing it', async ({ page }) => {
  await page.getByText('Google Drive', { exact: true }).click();
  await page.getByRole('button', { name: '繼續', exact: true }).click();
  await expect(page.getByRole('button', { name: '連接 Google Drive' })).toBeVisible();
  await expect(page.getByRole('button', { name: '使用 Google 登入' })).toHaveCount(0);
});
