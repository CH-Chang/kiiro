import { expect } from '@playwright/test';
import { postSigned, test } from './helpers.js';

test('connects an AI assistant after approval and disconnects it', async ({ page, context }) => {
  const claim = async (deviceCode: string) => page.request.post('/api/agents/token', { data: { deviceCode } });
  const { deviceCode, userCode } = await (await page.request.post('/api/agents/request', { data: {} })).json();
  expect((await claim(deviceCode)).status()).toBe(202);

  await page.goto(`/connect?${new URLSearchParams({ code: userCode, name: '測試助理' })}`);
  await expect(page.getByText(userCode, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '同意連線' }).click();
  await expect(page.getByRole('heading', { name: '已同意連線' })).toBeVisible();

  const { token, signingKey } = await (await claim(deviceCode)).json();
  const listLedgers = () => postSigned(page, 'agent/ledgers/list', [], signingKey, { Authorization: `Bearer ${token}` });
  expect((await listLedgers()).status()).toBe(200);

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('link', { name: '管理 AI 助理' }).click();
  await page.getByRole('button', { name: '複製給 AI 的提示詞' }).click();
  await expect(page.getByRole('button', { name: '已複製' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/ai/guide.md');

  const disconnect = page.getByRole('button', { name: '中斷 測試助理' });
  await disconnect.click();
  await expect(disconnect).toHaveCount(0);
  expect((await listLedgers()).status()).toBe(401);
});

test('explains a connection link without a code', async ({ page }) => {
  await page.goto('/connect');
  await expect(page.getByText('缺少連線代碼,請讓 AI 重新連線')).toBeVisible();
});
