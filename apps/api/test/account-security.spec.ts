import { createHash, createHmac, generateKeyPairSync, sign } from 'node:crypto';
import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryAccountSecurity } from '@kiiro/storage/memory/account-security';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { androidOrigin } from '../src/android-app.js';
import { createApp } from '../src/app.js';
import { findTotpStep } from '../src/totp.js';

const newApp = () =>
  createApp({
    store: createMemoryStore(),
    claimNonce: createMemoryNonceGuard(),
    agentGrants: createMemoryAgentGrants(),
    accountSecurity: createMemoryAccountSecurity(),
    readGuide: async () => '',
    verifyIdentity: async (subject) => ({ subject, email: `${subject}@example.com`, emailVerified: true, name: subject, photoUrl: null }),
    sessionSecret: 'x'.repeat(32),
    googleClientId: 'client',
    secureCookies: true,
  });

let app: ReturnType<typeof newApp>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T00:00:00Z') });
  app = newApp();
});
afterEach(() => vi.useRealTimers());

const wait = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

const post = (path: string, value: unknown) =>
  app.request(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
const signIn = (credential: string, secondFactor = true) => post('session', { credential, bearer: true, secondFactor });

const caller =
  ({ token, signingKey }: { token: string; signingKey: string }) =>
  async (path: string, value: unknown = null) => {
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
    return app.request(signed.path, { method: 'POST', headers, body });
  };

const totp = (secret: string) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret].map((character) => alphabet.indexOf(character).toString(2).padStart(5, '0')).join('');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac('sha1', Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)))).update(counter).digest();
  return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
};

const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest();

function createAuthenticator(origin: string) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y } = publicKey.export({ format: 'jwk' });
  const id = Buffer.from(crypto.randomUUID());
  const cose = Buffer.concat([
    Buffer.from('a5010203262001215820', 'hex'),
    Buffer.from(x!, 'base64url'),
    Buffer.from('225820', 'hex'),
    Buffer.from(y!, 'base64url'),
  ]);
  const authenticatorData = (flags: number) => Buffer.concat([sha256('localhost'), Buffer.from([flags, 0, 0, 0, 0])]);
  const clientData = (type: string, challenge: string) => Buffer.from(JSON.stringify({ type, challenge, origin }));
  const respond = (response: Record<string, Buffer>) => ({
    id: id.toString('base64url'),
    rawId: id.toString('base64url'),
    type: 'public-key',
    clientExtensionResults: {},
    response: Object.fromEntries(Object.entries(response).map(([key, value]) => [key, value.toString('base64url')])),
  });
  return {
    create(challenge: string) {
      const data = Buffer.concat([authenticatorData(0x45), Buffer.alloc(16), Buffer.from([0, id.length]), id, cose]);
      const attestationObject = Buffer.concat([
        Buffer.from('a363666d74646e6f6e656761747453746d74a068617574684461746158', 'hex'),
        Buffer.from([data.length]),
        data,
      ]);
      return respond({ clientDataJSON: clientData('webauthn.create', challenge), attestationObject });
    },
    get(challenge: string) {
      const clientDataJSON = clientData('webauthn.get', challenge);
      const data = authenticatorData(0x05);
      const signature = sign('sha256', Buffer.concat([data, sha256(clientDataJSON)]), privateKey);
      return respond({ clientDataJSON, authenticatorData: data, signature });
    },
  };
}

async function enable(name: string) {
  const alice = caller(await (await signIn(name)).json());
  const { secret, setup } = await (await alice('security/totp/begin')).json();
  expect((await alice('security/totp/enable', { setup, code: totp(secret) === '000000' ? '111111' : '000000' })).status).toBe(400);
  const { recoveryCodes } = await (await alice('security/totp/enable', { setup, code: totp(secret) })).json();
  return { alice, secret, recoveryCodes: recoveryCodes as string[] };
}

const pendingToken = async (name: string) => (await (await signIn(name)).json()).secondFactor.token as string;

it('matches the RFC 6238 test vector', async () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  expect(await findTotpStep(secret, '287082', 59_000)).toBe(1);
  expect(await findTotpStep(secret, '287082', 89_000)).toBe(1);
  expect(await findTotpStep(secret, '287082', 120_000)).toBeNull();
});

it('asks for a code once two-step sign-in is on', async () => {
  const { alice, secret, recoveryCodes } = await enable('alice');
  expect(await (await alice('security/status')).json()).toMatchObject({ enabled: true, recoveryCodes: 8, passkeys: [], canAddPasskey: true });
  expect((await signIn('alice', false)).status).toBe(403);

  const pending = await (await signIn('alice')).json();
  expect(pending).toEqual({ secondFactor: { token: expect.any(String), passkey: null } });
  const { token } = pending.secondFactor;
  expect((await post('session/verify', { token, code: totp(secret) })).status).toBe(400);

  wait(30);
  const verified = await (await post('session/verify', { token, code: totp(secret) })).json();
  expect(verified.user.email).toBe('alice@example.com');
  expect((await caller(verified)('cards/list', [])).status).toBe(200);
  expect((await post('session/verify', { token, code: totp(secret) })).status).toBe(400);

  const recovered = await post('session/verify', { token, code: recoveryCodes[0].toLowerCase() });
  expect(recovered.status).toBe(200);
  expect((await post('session/verify', { token, code: recoveryCodes[0] })).status).toBe(400);
  expect((await post('session/verify', { token: await pendingToken('alice'), code: recoveryCodes[1] })).status).toBe(200);

  wait(301);
  expect((await post('session/verify', { token, code: totp(secret) })).status).toBe(400);
});

it('locks after repeated wrong codes and recovers later', async () => {
  const { secret } = await enable('alice');
  const token = await pendingToken('alice');
  for (let attempt = 0; attempt < 5; attempt++) {
    expect((await post('session/verify', { token, code: 'AAAA-AAAA-AAAA-AAAA' })).status).toBe(400);
  }
  wait(30);
  expect((await post('session/verify', { token, code: totp(secret) })).status).toBe(409);
  wait(900);
  expect((await post('session/verify', { token: await pendingToken('alice'), code: totp(secret) })).status).toBe(200);
});

it('needs a code to turn two-step sign-in off or add a passkey', async () => {
  const { alice, secret } = await enable('alice');
  wait(30);
  expect((await alice('security/totp/disable', { code: 'AAAA' })).status).toBe(400);
  expect((await alice('security/passkeys/begin', { code: 'AAAA' })).status).toBe(400);
  const { options } = await (await alice('security/passkeys/begin', { code: totp(secret) })).json();
  expect(options.rp).toMatchObject({ name: 'KIIRO', id: 'localhost' });
  wait(30);
  expect((await alice('security/totp/disable', { code: totp(secret) })).status).toBe(200);
  expect(await (await signIn('alice')).json()).toHaveProperty('user');
});

it('signs in with a passkey created in the Android app', async () => {
  const { alice, secret } = await enable('alice');
  const add = async (origin: string) => {
    wait(30);
    const { options, setup } = await (await alice('security/passkeys/begin', { code: totp(secret) })).json();
    const authenticator = createAuthenticator(origin);
    const response = authenticator.create(options.challenge);
    return { authenticator, status: (await alice('security/passkeys/finish', { setup, name: '手機', response })).status };
  };
  expect((await add('android:apk-key-hash:other')).status).toBe(400);
  const { authenticator, status } = await add(androidOrigin);
  expect(status).toBe(200);

  const start = async (passkey: boolean) =>
    (await (await post('session', { credential: 'alice', bearer: true, secondFactor: true, passkey })).json()).secondFactor;
  expect((await start(false)).passkey).toBeNull();
  const { token, passkey } = await start(true);
  const answer = { token, passkey: authenticator.get(passkey.challenge) };
  const verified = await (await post('session/verify', answer)).json();
  expect((await caller(verified)('cards/list', [])).status).toBe(200);
  expect((await post('session/verify', answer)).status).toBe(400);
});

it('tells Android which app may use its passkeys', async () => {
  const [{ target }] = await (await app.request('/.well-known/assetlinks.json')).json();
  expect(target.package_name).toBe('app.kiiro.ledger');
  expect(target.sha256_cert_fingerprints[0]).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

it('needs a recent sign-in to turn two-step sign-in on', async () => {
  const alice = caller(await (await signIn('alice')).json());
  wait(601);
  const renewed = caller(await (await alice('session/renew', [])).json());
  expect((await renewed('security/totp/begin')).status).toBe(403);
});

it('keeps a setup for its own user', async () => {
  const alice = caller(await (await signIn('alice')).json());
  const mallory = caller(await (await signIn('mallory')).json());
  const { secret, setup } = await (await mallory('security/totp/begin')).json();
  expect((await alice('security/totp/enable', { setup, code: totp(secret) })).status).toBe(400);
});

it('signs every device out but lets the user back in', async () => {
  const phone = caller(await (await signIn('alice')).json());
  const laptop = caller(await (await signIn('alice')).json());
  const bob = caller(await (await signIn('bob')).json());
  wait(1);
  expect((await phone('security/sign-out-everywhere')).status).toBe(200);
  expect((await laptop('cards/list', [])).status).toBe(401);
  expect((await laptop('session/renew', [])).status).toBe(401);
  expect((await phone('cards/list', [])).status).toBe(401);
  expect((await bob('cards/list', [])).status).toBe(200);
  wait(1);
  expect((await caller(await (await signIn('alice')).json())('cards/list', [])).status).toBe(200);
});
