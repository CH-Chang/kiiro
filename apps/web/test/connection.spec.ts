import { afterEach, describe, expect, it, vi } from 'vitest';
import { findServer, normalizeServerUrl } from '../src/features/connection/server-address.js';

const saved = vi.hoisted(() => new Map<string, string>());

vi.mock('../src/platform/native-plugins.js', () => ({
  isNative: true,
  SecureStorage: {
    get: async ({ key }: { key: string }) => ({ value: saved.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => void saved.set(key, value),
    remove: async ({ key }: { key: string }) => void saved.delete(key),
  },
}));

afterEach(() => vi.unstubAllGlobals());

const respondWith = (health: unknown, config: unknown) =>
  vi.stubGlobal('fetch', async (url: string) => Response.json(url.endsWith('/health') ? health : config));

describe('server address', () => {
  it.each([
    ['kiiro.example.com', 'https://kiiro.example.com'],
    [' https://kiiro.example.com/ ', 'https://kiiro.example.com'],
    ['https://KIIRO.example.com/api/', 'https://kiiro.example.com'],
    ['kiiro.example.com:8443/calendar?x=1', 'https://kiiro.example.com:8443'],
  ])('normalizes %s', (input, expected) => expect(normalizeServerUrl(input)).toBe(expected));

  it.each(['', 'http://kiiro.example.com', 'ftp://kiiro.example.com', 'https://user:pass@kiiro.example.com', 'a b'])(
    'rejects "%s"',
    (input) => expect(() => normalizeServerUrl(input)).toThrow(),
  );

  it('accepts only a KIIRO server', async () => {
    respondWith({ ok: true }, { googleClientId: 'id' });
    expect(await findServer('kiiro.example.com/api')).toBe('https://kiiro.example.com');
    respondWith({ ok: true }, {});
    await expect(findServer('kiiro.example.com')).rejects.toThrow('不是 KIIRO 伺服器');
    vi.stubGlobal('fetch', async () => new Response('<html>'));
    await expect(findServer('kiiro.example.com')).rejects.toThrow('不是 KIIRO 伺服器');
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError()));
    await expect(findServer('kiiro.example.com')).rejects.toThrow('連不到伺服器');
  });
});

it('returns session credentials only to the server that issued them', async () => {
  const issued = { server: 'https://a.example', signingKey: 'key', token: 'token' };
  const first = await import('../src/platform/session-credentials.js');
  await first.sessionCredentials.save(issued);
  vi.resetModules();
  const { driveCredentials, sessionCredentials } = await import('../src/platform/session-credentials.js');
  expect(await sessionCredentials.read('https://b.example')).toBeNull();
  expect(await driveCredentials.read('https://a.example')).toBeNull();
  expect(await sessionCredentials.read('https://a.example')).toMatchObject({ token: 'token' });
  await sessionCredentials.clear();
  expect(await sessionCredentials.read('https://a.example')).toBeNull();
});
