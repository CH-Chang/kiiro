import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, type ServerType } from '@hono/node-server';
import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const script = fileURLToPath(new URL('../../web/public/ai/kiiro.mjs', import.meta.url));
let server: ServerType;
let origin: string;
let home: string;

const app = createApp({
  store: createMemoryStore(),
  claimNonce: createMemoryNonceGuard(),
  agentGrants: createMemoryAgentGrants(),
  readGuide: async () => 'guide',
  verifyIdentity: async (subject) => ({ subject, email: `${subject}@example.com`, emailVerified: true, name: subject, photoUrl: null }),
  sessionSecret: 'x'.repeat(32),
  googleClientId: 'client',
  secureCookies: true,
});

beforeAll(async () => {
  home = await mkdtemp(join(tmpdir(), 'kiiro-agent-'));
  origin = await new Promise((resolve) => {
    server = serve({ fetch: app.fetch, port: 0 }, (address: AddressInfo) => resolve(`http://localhost:${address.port}`));
  });
});

afterAll(async () => {
  server.close();
  await rm(home, { recursive: true });
});

const run = (...args: string[]) =>
  new Promise<{ code: number | null; output: string }>((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { env: { HOME: home, USERPROFILE: home, PATH: '' } });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', (code) => resolve({ code, output }));
  });

const read = async (...args: string[]) => JSON.parse((await run(...args)).output);

async function signIn(subject: string) {
  const response = await app.request('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential: subject, bearer: true }),
  });
  const { token, signingKey } = await response.json();
  return async (path: string, value: unknown) => {
    const body = JSON.stringify(value);
    const date = new Date().toISOString();
    const nonce = crypto.randomUUID();
    const request = { method: 'POST', path: `/api/${path}`, date, nonce, body: new TextEncoder().encode(body) };
    const signature = await signRequest(await importSigningKey(signingKey), request);
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Date': date,
      'X-Nonce': nonce,
      'X-Signature': signature,
    };
    return app.request(`/api/${path}`, { method: 'POST', headers, body });
  };
}

it('connects an agent after approval, limits what it can do and stops when revoked', async () => {
  const alice = await signIn('alice');
  await alice('ledgers/create', [{ name: '家', shared: true, statementDay: null }]);

  const { code, url } = await read('connect', origin, 'Claude');
  expect(url).toBe(`${origin}/connect?code=${code}&name=Claude`);
  expect((await run('ledgers', 'list')).code).toBe(1);

  expect((await alice('agents/approve', { code, name: 'Claude' })).status).toBe(200);
  expect(await read('wait')).toEqual({ connected: true });

  const ledgers = await read('ledgers', 'list');
  expect(ledgers.map(({ name }: { name: string }) => name)).toContain('家');
  expect(JSON.stringify(ledgers)).not.toContain('inviteCode');

  const homeLedger = ledgers.find(({ name }: { name: string }) => name === '家');
  const ledgerInput = join(home, 'ledger.json');
  await writeFile(ledgerInput, JSON.stringify([homeLedger.id, { ignoredRules: ['card-1:*'] }]));
  expect(await read('ledgers', 'update', ledgerInput)).toMatchObject({ name: '家', shared: true, ignoredRules: ['card-1:*'] });
  await writeFile(ledgerInput, JSON.stringify([homeLedger.id, { name: '新家用', statementDay: 15 }]));
  expect(await read('ledgers', 'update', ledgerInput)).toMatchObject({ name: '新家用', shared: true, statementDay: 15, ignoredRules: ['card-1:*'] });
  await writeFile(ledgerInput, JSON.stringify([homeLedger.id, { shared: false }]));
  expect((await run('ledgers', 'update', ledgerInput)).output).toContain('不允許修改');

  const input = join(home, 'purchase.json');
  const purchase = { id: 'purchase', cardId: null, paymentToolId: 'cash', channelId: null, amount: 120, overseas: false };
  await writeFile(input, JSON.stringify([{ ...purchase, date: '2026-01-31', note: '早餐', ledgerIds: [ledgers[0].id] }]));
  expect(await read('transactions', 'save', input)).toMatchObject({ amount: 120, note: '早餐' });
  expect((await run('transactions', 'delete', input)).output).toContain('不能使用此功能');
  expect((await run('users', 'profile')).code).toBe(1);

  const card = {
    catalogId: null, bankCode: '', bankName: '測試銀行', name: '測試卡', imageUrl: 'data:image/png;base64,AAAA', note: '',
    overseasFeeRate: 1.5, statementDay: 5, rounding: 'floor', planPolicy: 'daily', planSwitches: [], rules: [], caps: [],
  };
  const { id: cardId } = await (await alice('cards/create', [card])).json();
  const rule = { id: 'base', name: '國內 2%', rate: 2, unit: 'cash', unitValue: 1, stackGroup: 'base', match: { region: 'domestic' } };
  await writeFile(input, JSON.stringify([cardId, { rules: [rule] }]));
  expect((await run('cards', 'update', input)).code).toBe(0);
  const [saved] = await (await alice('cards/list', [])).json();
  expect(saved).toMatchObject({ name: '測試卡', imageUrl: card.imageUrl, rules: [rule] });

  const call = async (group: string, method: string, args: unknown[]) => {
    await writeFile(input, JSON.stringify(args));
    return read(group, method, input);
  };
  const drinks = await call('channels', 'saveCategory', [{ name: '飲料', icon: 'tag', color: 'stone', parentId: 'dining' }]);
  expect(await read('channels', 'listCategories')).toContainEqual(drinks);
  expect(await call('paymentTools', 'save', [{ name: '禮券', needsCard: false }])).toMatchObject({ name: '禮券' });
  const spent = { ...purchase, id: 'spent', cardId, paymentToolId: 'physical-card', amount: 1000, date: '2026-01-31', note: '', ledgerIds: [ledgers[0].id] };
  expect(await call('transactions', 'save', [spent])).toMatchObject({ reward: 20 });
  const spendTarget = { amount: 500, period: 'month' };
  await call('cards', 'update', [cardId, { rules: [{ ...rule, rate: 3, spendTarget }] }]);
  expect(await call('transactions', 'targetProgress', [cardId, '2026-01-31'])).toEqual({ base: { amount: 1000, count: 1 } });
  expect(await call('transactions', 'recalculate', [cardId, '2026-01-01'])).toBe(1);
  expect(await call('transactions', 'listLedger', [ledgers[0].id])).toContainEqual(expect.objectContaining({ id: 'spent', reward: 30 }));
  for (const method of ['delete', 'deleteCategory']) {
    await writeFile(input, JSON.stringify([drinks.id]));
    expect((await run('channels', method, input)).output).toContain('不能使用此功能');
  }

  const [agent] = await (await alice('agents/list', [])).json();
  expect(agent.name).toBe('Claude');
  const mallory = await signIn('mallory');
  await mallory('agents/revoke', { id: agent.id });
  expect((await run('ledgers', 'list')).code).toBe(0);
  await alice('agents/revoke', { id: agent.id });
  expect((await run('ledgers', 'list')).output).toContain('已中斷連線');
}, 30_000);
