import { expect, type Page } from '@playwright/test';
import { todayInTaipei } from '@kiiro/core';
import { callApi, cardWithRule, pick, savePurchase, test } from './helpers.js';

const addChannels = async (page: Page) => {
  const channels = [];
  for (const [prefix, categoryId] of [['餐廳', 'dining'], ['商店', 'shopping']]) {
    for (let index = 1; index <= 11; index++) {
      channels.push(await callApi(page, 'channels/save', [{ name: `${prefix}${String(index).padStart(2, '0')}`, categoryId }]));
    }
  }
  return channels as { id: string; name: string }[];
};

test('shortlists channels by habit and picks the rest from a drawer', async ({ page }) => {
  const channels = await addChannels(page);
  await savePurchase(page, { channelId: channels.find(({ name }) => name === '餐廳11')!.id });
  await page.goto('/record');
  const radios = page.getByRole('group', { name: '通路', exact: true }).getByRole('radio');
  await expect(radios).toHaveCount(7);
  await expect(radios.nth(1)).toHaveAccessibleName('餐廳11');

  await page.getByRole('button', { name: '全部 22 個通路' }).click();
  const drawer = page.getByRole('dialog', { name: '挑選通路' });
  const channel = drawer.getByRole('button', { name: '商店11', exact: true });
  await expect(channel).toHaveCount(0);
  await drawer.getByRole('button', { name: /購物百貨/ }).click();
  await expect(channel).toBeVisible();
  await drawer.getByLabel('搜尋通路').fill('店11');
  await drawer.getByLabel('搜尋通路').press('Enter');
  await expect(drawer.getByRole('button', { name: /餐飲美食/ })).toHaveCount(0);
  await channel.click();
  await expect(drawer).toHaveCount(0);
  await expect(page.getByRole('radio', { name: '商店11' })).toBeChecked();
  await expect(radios).toHaveCount(7);
});

test('folds channel groups when there are many channels', async ({ page }) => {
  await addChannels(page);
  await page.goto('/channels');
  const group = page.getByRole('button', { name: /餐飲美食/ });
  const channel = page.getByRole('button', { name: '餐廳05', exact: true });
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  await expect(channel).toHaveCount(0);
  await group.click();
  await expect(channel).toBeVisible();
  await group.click();
  await expect(channel).toHaveCount(0);
  await page.getByLabel('搜尋通路').fill('廳05');
  await expect(channel).toBeVisible();
  await expect(page.getByRole('button', { name: /購物百貨/ })).toHaveCount(0);
});

test('chooses several channels for a rule', async ({ page }) => {
  await addChannels(page);
  await callApi(page, 'cards/create', [cardWithRule('測試卡', {})]);
  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '編輯 測試卡加碼' }).click();
  const editor = page.getByRole('dialog', { name: '編輯回饋規則' });
  await editor.getByRole('button', { name: '所有通路' }).click();
  await editor.getByRole('button', { name: '挑選通路' }).click();
  const drawer = page.getByRole('dialog', { name: '挑選通路' });
  await drawer.getByRole('button', { name: /餐飲美食/ }).click();
  await drawer.getByText('餐廳01', { exact: true }).click();
  await drawer.getByText('餐廳02', { exact: true }).click();
  await expect(drawer.getByText('已選 2')).toBeVisible();
  await drawer.getByRole('button', { name: '完成' }).click();
  await expect(drawer).toHaveCount(0);
  await editor.getByRole('button', { name: '儲存' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText(/餐廳01、餐廳02/)).toBeVisible();
});

test('shortlists the best cards and picks the rest by bank', async ({ page }) => {
  for (const [index, name] of ['一號卡', '二號卡', '三號卡', '四號卡', '五號卡'].entries()) {
    await callApi(page, 'cards/create', [{ ...cardWithRule(name, { rate: index + 1 }), bankName: index % 2 ? '晴空銀行' : '海洋銀行' }]);
  }
  await page.goto('/record');
  await expect(page.getByText('先以 1,000 元試算')).toBeVisible();
  const best = page.getByRole('button', { name: /海洋銀行 五號卡/ });
  await expect(best).toContainText('最划算');
  await expect(best).toContainText('50');
  await page.getByLabel('金額', { exact: true }).fill('2000');
  await expect(best).toContainText('100');
  await expect(page.getByText('先以 1,000 元試算')).toHaveCount(0);

  await page.getByRole('button', { name: '全部 5 張' }).click();
  const drawer = page.getByRole('dialog', { name: '挑選卡片' });
  await expect(drawer.getByRole('heading', { name: '海洋銀行' })).toBeVisible();
  await expect(drawer.getByRole('heading', { name: '晴空銀行' })).toBeVisible();
  await drawer.getByRole('button', { name: /二號卡/ }).click();
  await expect(drawer).toHaveCount(0);
  await expect(page.getByRole('button', { name: /晴空銀行 二號卡/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('$1,960')).toBeVisible();
});

test('closes a ledger period early and reopens it', async ({ page }) => {
  const today = todayInTaipei();
  const statementDay = today.endsWith('-01') ? 15 : 1;
  await callApi(page, 'ledgers/create', [{ name: '家用', shared: false, statementDay }]);
  await page.goto('/ledgers/report');
  await pick(page, page.getByLabel('目前帳本').filter({ visible: true }), '家用');
  await expect(page.getByRole('heading', { name: '家用 報表' })).toBeVisible();
  const period = page.getByLabel('期間', { exact: true });
  await expect(period).not.toContainText(`至 ${today}`);

  await page.getByRole('button', { name: '提早結帳', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '結帳', exact: true }).click();
  await expect(page.getByText(/提早結帳,之後的支出算到下一期/)).toBeVisible();
  await expect(period).toContainText(`至 ${today}`);
  await page.reload();
  await expect(period).toContainText(`至 ${today}`);

  await page.getByRole('button', { name: '取消提早結帳' }).click();
  await expect(page.getByRole('button', { name: '提早結帳', exact: true })).toBeVisible();
  await expect(period).not.toContainText(`至 ${today}`);
});

test('rounds rewards over the whole statement after changing the card', async ({ page }) => {
  const { id: cardId } = await callApi(page, 'cards/create', [cardWithRule('尾數卡', { rate: 1 })]);
  for (const note of ['尾數甲', '尾數乙']) await savePurchase(page, { cardId, paymentToolId: 'physical-card', amount: 150, note });
  await page.goto('/calendar');
  const entries = page.getByRole('listitem').filter({ hasText: '尾數' });
  await expect(entries.filter({ hasText: '省 1' })).toHaveCount(2);

  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '編輯卡片' }).click();
  const dialog = page.getByRole('dialog');
  await pick(page, dialog.getByLabel('回饋尾數'), '整期加總後無條件捨去');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('/calendar');
  await expect(entries.filter({ hasText: '省 1' })).toHaveCount(1);
  await expect(entries.filter({ hasText: '省 2' })).toHaveCount(1);
});

test('shares a new point value with the other rules of the card', async ({ page }) => {
  const points = { unit: 'point', unitValue: 0.3 };
  const [first] = cardWithRule('甲', points).rules;
  const [second] = cardWithRule('乙', { ...points, id: 's' }).rules;
  await callApi(page, 'cards/create', [{ ...cardWithRule('點數卡', {}), rules: [first, second] }]);
  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '編輯 甲加碼' }).click();
  const dialog = page.getByRole('dialog');
  const share = dialog.getByRole('checkbox', { name: /另外 1 條/ });
  await expect(share).toHaveCount(0);
  await dialog.getByLabel('每點價值(元)').fill('0.5');
  await expect(share).toBeChecked();
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: '編輯 乙加碼' }).click();
  await expect(dialog.getByLabel('每點價值(元)')).toHaveValue('0.5');
});

test('trims the white margin of an uploaded portrait card', async ({ page }) => {
  const picture = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 400 });
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 300, 400);
    context.fillStyle = '#c00';
    context.fillRect(55, 50, 190, 301);
    return canvas.toDataURL().split(',')[1];
  });
  await page.goto('/cards/rules');
  await page.getByRole('button', { name: '新增卡片' }).click();
  await page.getByRole('button', { name: '找不到?自行輸入' }).click();
  await page.getByLabel('卡面圖片').setInputFiles({ name: 'card.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') });
  const preview = page.getByRole('dialog').locator('img[src^="data:"]');
  await expect(preview).toBeVisible();
  const { width, height, edge } = await preview.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')!;
    context.drawImage(image, 0, 0);
    return { width, height, edge: [...context.getImageData(4, height / 2, 1, 1).data] };
  });
  expect(height).toBeGreaterThan(width);
  expect(edge[0]).toBeGreaterThan(150);
  expect(edge[1]).toBeLessThan(60);
});

test('nests categories and fills in overseas spending from the channel', async ({ page }) => {
  await callApi(page, 'cards/create', [cardWithRule('餐飲卡', { categoryIds: ['dining'] })]);
  await page.goto('/channels');
  await page.getByRole('button', { name: '管理類別' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('類別名稱').fill('飲料');
  await pick(page, dialog.getByLabel('上層類別'), '餐飲美食');
  await dialog.getByRole('button', { name: '新增類別' }).click();
  await expect(dialog.getByText('餐飲美食 › 飲料')).toBeVisible();
  await dialog.getByRole('button', { name: '關閉' }).click();

  await page.getByRole('button', { name: '新增通路' }).click();
  await dialog.getByLabel('通路名稱').fill('京都咖啡');
  await pick(page, dialog.getByLabel('類別'), '餐飲美食 › 飲料');
  await pick(page, dialog.getByLabel('消費地區'), '海外');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByRole('heading', { name: '飲料', exact: true })).toBeVisible();

  await page.goto('/record');
  const overseas = page.getByLabel('海外消費');
  await expect(overseas).not.toBeChecked();
  await page.getByText('京都咖啡', { exact: true }).click();
  await expect(overseas).toBeChecked();
  await page.getByText('未分類', { exact: true }).click();
  await expect(overseas).not.toBeChecked();
});
