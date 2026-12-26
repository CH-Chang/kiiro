import { readFile } from 'node:fs/promises';
import { signRequest, importSigningKey } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { createD1Driver, createSqlNonceGuard, createSqlStore, migrate, migrations, type D1Client } from '@kiiro/storage/sql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { createApp } from '../src/app.js';

interface Session {
  cookie?: string;
  token?: string;
  signingKey: string;
}

async function sign(path: string, body: string, { cookie = '', token, signingKey }: Session, overrides: { date?: string; nonce?: string } = {}) {
  const { date = new Date().toISOString(), nonce = crypto.randomUUID() } = overrides;
  const signature = await signRequest(await importSigningKey(signingKey), {
    method: 'POST',
    path: `/api/${path}`,
    date,
    nonce,
    body: new TextEncoder().encode(body),
  });
  return {
    'Content-Type': 'application/json',
    'X-Date': date,
    'X-Nonce': nonce,
    'X-Signature': signature,
    ...(token ? { Authorization: `Bearer ${token}` } : { cookie }),
  };
}

const createTestApp = (store = createMemoryStore(), claimNonce = createMemoryNonceGuard()) => {
  const app = createApp({
    store,
    claimNonce,
    agentGrants: createMemoryAgentGrants(),
    readGuide: async () => 'guide',
    verifyIdentity: async (credential) => {
      if (credential === 'bad') throw new Error('invalid');
      return { subject: credential, email: `${credential}@example.com`, emailVerified: true, name: credential, photoUrl: null };
    },
    sessionSecret: 'x'.repeat(32),
    googleClientId: 'client',
    secureCookies: true,
    webOrigins: ['https://pages.example'],
  });
  const send = (path: string, body: string, headers: Record<string, string>) =>
    app.request(`/api/${path}`, { method: 'POST', headers, body });
  const post = async (path: string, value: unknown, session?: Session) => {
    const body = JSON.stringify(value);
    return send(path, body, session ? await sign(path, body, session) : { 'Content-Type': 'application/json' });
  };
  const signIn = async (name: string) => {
    const response = await post('session', { credential: name });
    const { user, signingKey } = await response.json();
    return { cookie: response.headers.get('set-cookie')!.split(';')[0], signingKey, user, response };
  };
  return { app, send, post, signIn };
};

describe('session', () => {
  it('sets a hardened cookie', async () => {
    const { response } = await createTestApp().signIn('alice');
    const header = response.headers.get('set-cookie')!;
    expect(header).toMatch(/^__Host-session=/);
    for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) expect(header).toContain(attribute);
  });

  it('gives clients on other origins a bearer token instead of a cookie', async () => {
    const { send, post } = createTestApp();
    const response = await post('session', { credential: 'alice', bearer: true });
    expect(response.headers.get('set-cookie')).toBeNull();
    const session: Session = await response.json();
    const list = async (headers: Record<string, string>) =>
      send('ledgers/list', '[]', { ...(await sign('ledgers/list', '[]', session)), ...headers });
    const allowed = await list({ Origin: 'https://localhost' });
    expect(allowed.status).toBe(200);
    expect((await list({ Origin: 'https://pages.example' })).headers.get('access-control-allow-origin')).toBe('https://pages.example');
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect((await list({ Origin: 'https://evil.example' })).headers.get('access-control-allow-origin')).toBeNull();
  });

  it('rejects bad credentials, missing sessions and forged tokens', async () => {
    const { post, signIn } = createTestApp();
    expect((await post('session', { credential: 'bad' })).status).toBe(401);
    expect((await post('ledgers/list', [])).status).toBe(401);
    const alice = await signIn('alice');
    expect((await post('ledgers/list', [], { ...alice, cookie: `${alice.cookie.slice(0, -4)}AAAA` })).status).toBe(401);
    expect((await post('ledgers/list', [], alice)).status).toBe(200);
  });
});

describe('session renewal', () => {
  it('keeps the signing key so that other tabs stay signed in', async () => {
    const { post, signIn } = createTestApp();
    const alice = await signIn('alice');
    const renewed = await post('session/renew', [], alice);
    const cookie = renewed.headers.get('set-cookie')!.split(';')[0];
    expect(await renewed.json()).toEqual({ signingKey: alice.signingKey });
    expect((await post('ledgers/list', [], { ...alice, cookie })).status).toBe(200);

    const session: Session = await (await post('session', { credential: 'bob', bearer: true })).json();
    const next: Session = await (await post('session/renew', [], session)).json();
    expect(next.signingKey).toBe(session.signingKey);
    expect((await post('ledgers/list', [], next)).status).toBe(200);
  });

  it('needs a signature', async () => {
    const { send, signIn } = createTestApp();
    const { cookie } = await signIn('alice');
    expect((await send('session/renew', '[]', { 'Content-Type': 'application/json', cookie })).status).toBe(401);
  });
});

describe('request signature', () => {
  const path = 'ledgers/list';

  it('requires every signature header', async () => {
    const { send, signIn } = createTestApp();
    const headers = await sign(path, '[]', await signIn('alice'));
    for (const name of ['X-Date', 'X-Nonce', 'X-Signature']) {
      expect((await send(path, '[]', { ...headers, [name]: '' })).status, name).toBe(401);
    }
  });

  it('rejects a changed body, a changed path and another session key', async () => {
    const { send, signIn } = createTestApp();
    const alice = await signIn('alice');
    const bob = await signIn('bob');
    const headers = await sign(path, '[]', alice);
    expect((await send(path, '[ ]', headers)).status).toBe(401);
    expect((await send('cards/list', '[]', headers)).status).toBe(401);
    expect((await send(path, '[]', await sign(path, '[]', { ...alice, signingKey: bob.signingKey }))).status).toBe(401);
    expect((await send(path, '[]', headers)).status).toBe(200);
  });

  it('accepts each request only once', async () => {
    const { send, signIn } = createTestApp();
    const headers = await sign(path, '[]', await signIn('alice'));
    const statuses = (await Promise.all([1, 2, 3].map(() => send(path, '[]', headers)))).map(({ status }) => status);
    expect(statuses.sort()).toEqual([200, 409, 409]);
  });

  it('rejects old and future requests and tells the client the server time', async () => {
    const { send, signIn } = createTestApp();
    const alice = await signIn('alice');
    for (const minutes of [-6, 6]) {
      const date = new Date(Date.now() + minutes * 60_000).toISOString();
      const response = await send(path, '[]', await sign(path, '[]', alice, { date }));
      expect(response.status).toBe(403);
      expect(Math.abs((await response.json()).serverTime - Date.now())).toBeLessThan(5000);
    }
  });
});

describe('procedures', () => {
  it('exposes only listed methods', async () => {
    const { post, signIn } = createTestApp();
    const alice = await signIn('alice');
    for (const path of ['users/signIn', 'constructor/name', 'ledgers/toString', 'ledgers/__proto__']) {
      expect((await post(path, [], alice)).status, path).toBe(404);
    }
  });

  it('ignores a client supplied user id and malformed input', async () => {
    const { post, signIn } = createTestApp();
    const alice = await signIn('alice');
    expect((await post('ledgers/list', ['someone-else'], alice)).status).toBe(400);
    expect((await post('ledgers/join', [{ $ne: null }], alice)).status).toBe(400);
    expect((await post('ledgers/join', ['nope'], alice)).status).toBe(404);
  });

  it('refuses non-JSON and oversized bodies', async () => {
    const { app, post, signIn } = createTestApp();
    const alice = await signIn('alice');
    const form = await app.request('/api/ledgers/list', { method: 'POST', body: '[]', headers: { cookie: alice.cookie } });
    expect(form.status).toBe(415);
    expect((await post('users/rename', ['x'.repeat(300_000)], alice)).status).toBe(413);
  });
});

describe('Cloudflare D1', () => {
  let platform: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Client }>>>;

  beforeAll(async () => {
    platform = await getPlatformProxy({ persist: false });
  }, 30_000);
  afterAll(() => platform.dispose());

  it('records and lists a shared purchase', async () => {
    const driver = createD1Driver(platform.env.DB);
    await migrate(driver);
    const { post, signIn } = createTestApp(createSqlStore(driver), createSqlNonceGuard(driver));
    const alice = await signIn('alice');
    const bob = await signIn('bob');
    const input = { name: '家庭', shared: true, statementDay: 31, ignoreRewards: true, ignoredRules: ['card-1:bonus'] };
    const ledger = await (await post('ledgers/create', [input], alice)).json();
    expect(ledger).toMatchObject({ ignoreRewards: true, ignoredRules: ['card-1:bonus'] });
    const renamed = await (await post('ledgers/update', [ledger.id, { name: '家庭帳本', shared: true, statementDay: 31 }], alice)).json();
    expect(renamed).toMatchObject({ ignoreRewards: true, ignoredRules: ['card-1:bonus'] });
    expect((await post('ledgers/join', [ledger.inviteCode], bob)).status).toBe(200);
    const purchase = {
      id: 'tx',
      cardId: null,
      paymentToolId: 'cash',
      channelId: null,
      amount: 88,
      overseas: false,
      date: '2026-10-05',
      note: '晚餐',
      ledgerIds: [ledger.id],
    };
    expect((await post('transactions/save', [purchase], bob)).status).toBe(200);
    const entries = await (await post('transactions/listLedger', [ledger.id], alice)).json();
    expect(entries).toMatchObject([{ id: 'tx', amount: 88, note: '晚餐', userId: bob.user.id }]);
  }, 30_000);

  it('keeps the migration file in sync with the schema', async () => {
    for (const [name, statements] of Object.entries(migrations)) {
      const file = await readFile(new URL(`../migrations/${name}.sql`, import.meta.url), 'utf8');
      expect(file.replaceAll('\r\n', '\n')).toBe(`${statements.join(';\n')};\n`);
    }
  });
});
