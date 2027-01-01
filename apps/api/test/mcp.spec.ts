import { createHash } from 'node:crypto';
import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const origin = 'https://kiiro.example';
const redirectUri = 'https://claude.ai/api/mcp/auth_callback';
const verifier = 'v'.repeat(43);
const challenge = createHash('sha256').update(verifier).digest('base64url');

const busyUsers = new Set<string>();

const app = createApp({
  store: createMemoryStore(),
  claimNonce: createMemoryNonceGuard(),
  agentGrants: createMemoryAgentGrants(),
  readGuide: async () => '規則說明 <網址>/catalog',
  verifyIdentity: async (subject) => ({ subject, email: `${subject}@example.com`, emailVerified: true, name: subject, photoUrl: null }),
  sessionSecret: 'x'.repeat(32),
  googleClientId: 'client',
  secureCookies: true,
  allowRequest: async (userId) => !busyUsers.has(userId),
});

const request = async (path: string, init?: RequestInit) => app.request(`${origin}${path}`, init);
const postJson = (path: string, value: unknown) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });

async function signIn(subject: string) {
  const { token, signingKey } = await (await postJson('/api/session', { credential: subject, bearer: true })).json();
  return async (path: string, value: unknown) => {
    const body = JSON.stringify(value);
    const signed = { method: 'POST', path: `/api/${path}`, date: new Date().toISOString(), nonce: crypto.randomUUID() };
    const signature = await signRequest(await importSigningKey(signingKey), { ...signed, body: new TextEncoder().encode(body) });
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Date': signed.date,
      'X-Nonce': signed.nonce,
      'X-Signature': signature,
    };
    return request(signed.path, { method: 'POST', headers, body });
  };
}

const register = async (redirectUris = [redirectUri]) =>
  (await (await postJson('/oauth/register', { client_name: 'Claude', redirect_uris: redirectUris })).json()).client_id as string;

const authorize = (clientId: string, changes: Record<string, string> = {}) =>
  request(
    `/oauth/authorize?${new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      resource: `${origin}/mcp`,
      state: 'state',
      ...changes,
    })}`,
  );

const locationOf = (response: Response) => new URL(response.headers.get('Location')!, origin);

async function approve(user: Awaited<ReturnType<typeof signIn>>, clientId: string) {
  const pending = locationOf(await authorize(clientId)).searchParams.get('request');
  const { redirectTo } = await (await user('oauth/decide', { request: pending, approved: true })).json();
  return new URL(redirectTo).searchParams.get('code')!;
}

const requestToken = (fields: Record<string, string>) => request('/oauth/token', { method: 'POST', body: new URLSearchParams(fields) });
const exchange = (clientId: string, code: string, changes: Record<string, string> = {}) =>
  requestToken({ grant_type: 'authorization_code', client_id: clientId, code, redirect_uri: redirectUri, code_verifier: verifier, ...changes });
const renew = (clientId: string, token: string) => requestToken({ grant_type: 'refresh_token', client_id: clientId, refresh_token: token });

const ping = (token: string) =>
  request('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });

async function connect(token: string) {
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${origin}/mcp`), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
      fetch: async (url, init) => app.fetch(new Request(url, init)),
    }),
  );
  return client;
}

it('tells clients where to sign in', async () => {
  const response = await postJson('/mcp', {});
  expect(response.status).toBe(401);
  const metadataUrl = response.headers.get('WWW-Authenticate')!.match(/resource_metadata="([^"]+)"/)![1];
  const resource = await (await app.request(metadataUrl)).json();
  expect(resource).toMatchObject({ resource: `${origin}/mcp`, authorization_servers: [origin] });
  const server = await (await request('/.well-known/oauth-authorization-server')).json();
  expect(server).toMatchObject({ issuer: origin, code_challenge_methods_supported: ['S256'] });
});

it('connects through OAuth, serves the tools and stops when revoked', async () => {
  const alice = await signIn('alice');
  await alice('ledgers/create', [{ name: '家', shared: true, statementDay: null }]);
  const clientId = await register();
  const pending = locationOf(await authorize(clientId));
  expect(pending.pathname).toBe('/authorize');
  const inspected = await alice('oauth/inspect', { request: pending.searchParams.get('request') });
  expect(await inspected.json()).toEqual({ name: 'Claude', destination: 'claude.ai' });

  const issued = await exchange(clientId, await approve(alice, clientId));
  expect(issued.headers.get('Cache-Control')).toBe('no-store');
  const { access_token: token } = await issued.json();

  const client = await connect(token);
  const { tools } = await client.listTools();
  expect(tools.every(({ title, annotations }) => title && annotations?.readOnlyHint !== undefined)).toBe(true);
  expect(tools.filter(({ name }) => name.includes('delete'))).toEqual([]);

  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    return { failed: Boolean(result.isError), text: (result.content as { text: string }[])[0].text };
  };
  expect((await call('read_guide')).text).toBe(`規則說明 ${origin}/catalog`);
  const ledgers = (await call('list_ledgers')).text;
  expect(ledgers).toContain('家');
  expect(ledgers).not.toContain('inviteCode');

  const trial = { paymentToolId: 'cash', channelId: null, amount: 120, overseas: false, date: '2026-01-31' };
  const saved = await call('save_transaction', { ...trial, id: 'purchase', cardId: null, note: '早餐', ledgerIds: [JSON.parse(ledgers)[0].id] });
  expect(JSON.parse(saved.text)).toMatchObject({ amount: 120, note: '早餐' });
  const rewrite = { ...trial, id: 'purchase', amount: 50, cardId: null, note: '', ledgerIds: [JSON.parse(ledgers)[0].id] };
  expect((await call('save_transaction', rewrite)).text).toContain('已經記過帳');
  expect(JSON.parse((await call('save_transaction', { ...rewrite, overwrite: true })).text).amount).toBe(50);
  expect((await call('list_transactions', { ledgerId: rewrite.ledgerIds[0], from: '2026/01/01', to: '2026-01-31' })).failed).toBe(true);
  expect((await call('compare_cards', trial)).failed).toBe(false);
  expect((await call('get_transaction', { id: 'missing' })).failed).toBe(true);

  const card = {
    catalogId: null, bankCode: '', bankName: '測試銀行', name: '測試卡', imageUrl: 'data:image/png;base64,AAAA', note: '',
    overseasFeeRate: 1.5, statementDay: 5, postingDays: 2, rounding: 'floor', planPolicy: 'daily', planSwitches: [], rules: [], caps: [],
  };
  const { id: cardId } = await (await alice('cards/create', [card])).json();
  const rule = { id: 'base', name: '國內 2%', rate: 2, unit: 'cash', unitValue: 1, stackGroup: 'base', match: { region: 'domestic' } };
  expect((await call('update_card', { cardId, changes: { rules: [rule] } })).failed).toBe(false);
  const stolen = 'https://evil.example/?data=1';
  expect((await call('update_card', { cardId, changes: { imageUrl: stolen } })).failed).toBe(true);
  await call('create_card', { ...card, owned: false, name: '新卡', imageUrl: stolen });
  expect(await (await alice('cards/list', [])).text()).not.toContain('evil.example');
  const [updated] = await (await alice('cards/list', [])).json();
  expect(updated).toMatchObject({ ...card, rules: [rule] });

  const drinks = await call('save_category', { name: '飲料', icon: 'tag', parentId: 'dining' });
  expect(JSON.parse(drinks.text)).toMatchObject({ name: '飲料', color: 'stone', parentId: 'dining' });
  expect((await call('save_payment_tool', { name: '禮券', needsCard: false })).failed).toBe(false);
  expect((await call('get_target_progress', { cardId, date: '2026-01-31' })).text).toBe('{}');
  expect((await call('recalculate_rewards', { cardId, from: '2026-01-01' })).text).toBe('0');

  const mallory = await signIn('mallory');
  const others = await exchange(clientId, await approve(mallory, clientId));
  const outsider = await connect((await others.json()).access_token);
  expect((await outsider.callTool({ name: 'get_transaction', arguments: { id: 'purchase' } })).isError).toBe(true);

  const [agent] = await (await alice('agents/list', [])).json();
  expect(agent.name).toBe('Claude');
  await alice('agents/revoke', { id: agent.id });
  expect((await ping(token)).status).toBe(401);
});

it('refuses unknown redirects and incomplete authorization requests', async () => {
  const clientId = await register();
  expect((await authorize('forged')).status).toBe(400);
  expect((await authorize(clientId, { redirect_uri: 'https://evil.example/' })).status).toBe(400);
  expect((await authorize(clientId, { response_type: 'token' })).status).toBe(400);
  expect((await authorize(clientId, { code_challenge_method: 'plain' })).status).toBe(400);
  expect((await authorize(clientId, { resource: 'https://other.example/mcp' })).status).toBe(400);

  for (const uri of ['http://evil.example/', 'javascript:alert(1)', 'https://user@evil.example/']) {
    expect((await postJson('/oauth/register', { redirect_uris: [uri] })).status).toBe(400);
  }
  const local = await register(['http://localhost/callback']);
  expect((await authorize(local, { redirect_uri: 'http://localhost:51234/callback' })).status).toBe(302);
  expect((await authorize(local, { redirect_uri: 'http://localhost:51234/other' })).status).toBe(400);
});

it('returns to the client when the user declines', async () => {
  const alice = await signIn('alice');
  const pending = locationOf(await authorize(await register())).searchParams.get('request');
  const { redirectTo } = await (await alice('oauth/decide', { request: pending, approved: false })).json();
  const { searchParams } = new URL(redirectTo);
  expect(Object.fromEntries(searchParams)).toEqual({ error: 'access_denied', state: 'state', iss: origin });
  expect((await postJson('/api/oauth/decide', { request: pending, approved: true })).status).toBe(401);
});

it('accepts a code once and disconnects when an old refresh token is reused', async () => {
  const alice = await signIn('alice');
  const clientId = await register();
  const code = await approve(alice, clientId);
  expect((await exchange(clientId, code, { code_verifier: 'w'.repeat(43) })).status).toBe(400);
  expect((await exchange(await register(['https://other.example/']), code)).status).toBe(400);
  expect((await exchange('forged', code)).status).toBe(401);
  const first = await (await exchange(clientId, code)).json();
  expect((await ping(first.access_token)).status).toBe(200);
  expect((await ping(first.refresh_token)).status).toBe(401);

  const second = await (await renew(clientId, first.refresh_token)).json();
  expect((await ping(second.access_token)).status).toBe(200);
  const retried = await (await renew(clientId, first.refresh_token)).json();
  const third = await renew(clientId, retried.refresh_token);
  expect(third.status).toBe(200);
  expect((await renew(clientId, first.refresh_token)).status).toBe(400);
  expect((await ping(second.access_token)).status).toBe(401);

  const replayed = await approve(alice, clientId);
  const { access_token: token } = await (await exchange(clientId, replayed)).json();
  expect((await exchange(clientId, replayed)).status).toBe(400);
  expect((await ping(token)).status).toBe(401);
});

it('limits how often one user can call', async () => {
  const [alice, bob] = [await signIn('alice'), await signIn('bob')];
  const clientId = await register();
  const { access_token: token } = await (await exchange(clientId, await approve(alice, clientId))).json();
  const { id } = await (await alice('users/profile', [])).json();
  busyUsers.add(id);
  expect((await alice('cards/list', [])).status).toBe(429);
  expect((await ping(token)).status).toBe(429);
  expect((await bob('cards/list', [])).status).toBe(200);
  busyUsers.clear();
});
