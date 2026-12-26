import { createHash } from 'node:crypto';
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

test('approves an MCP client through OAuth and disconnects it', async ({ page }) => {
  const redirectUri = 'https://assistant.example/callback';
  const verifier = 'v'.repeat(43);
  const registration = { client_name: '測試連接器', redirect_uris: [redirectUri] };
  const { client_id: clientId } = await (await page.request.post('/oauth/register', { data: registration })).json();
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    state: 'state',
  });
  await page.route(`${redirectUri}*`, (route) => route.fulfill({ body: 'connected' }));
  await page.goto(`/oauth/authorize?${query}`);
  await expect(page.getByText('assistant.example')).toBeVisible();
  await page.getByRole('button', { name: '同意連線' }).click();
  await page.waitForURL(`${redirectUri}*`);
  const returned = new URL(page.url()).searchParams;
  expect(returned.get('state')).toBe('state');

  const form = { grant_type: 'authorization_code', client_id: clientId, redirect_uri: redirectUri, code_verifier: verifier };
  const token = await page.request.post('/oauth/token', { form: { ...form, code: returned.get('code')! } });
  const { access_token: accessToken } = await token.json();
  const listTools = () =>
    page.request.post('/mcp', {
      data: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      headers: { Accept: 'application/json, text/event-stream', Authorization: `Bearer ${accessToken}` },
    });
  expect((await listTools()).status()).toBe(200);

  await page.goto('/settings/ai');
  const disconnect = page.getByRole('button', { name: '中斷 測試連接器' });
  await disconnect.click();
  await expect(disconnect).toHaveCount(0);
  expect((await listTools()).status()).toBe(401);
});

test('explains a connection link without a code', async ({ page }) => {
  await page.goto('/connect');
  await expect(page.getByText('缺少連線代碼,請讓 AI 重新連線')).toBeVisible();
});
