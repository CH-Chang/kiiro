import { afterEach, expect, it, vi } from 'vitest';
import { createDriveSession, hasDriveSession } from '../src/app/drive-session.js';
import { clearReconnect, DriveConsentError, useDriveAccess } from '../src/stores/drive-access.js';

const saved = vi.hoisted(() => new Map<string, string>());

vi.mock('../src/platform/native-plugins.js', () => ({
  isNative: true,
  SecureStorage: {
    get: async ({ key }: { key: string }) => ({ value: saved.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => void saved.set(key, value),
    remove: async ({ key }: { key: string }) => void saved.delete(key),
  },
}));

const session = { token: 'session', signingKey: 'key' };

const respond = (renewal: () => Response) => {
  const requests: string[] = [];
  vi.stubGlobal('location', { origin: 'https://kiiro.example' });
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url);
    return url.endsWith('connect') ? Response.json({ accessToken: 'first', expiresIn: 3600, session }) : renewal();
  });
  return requests;
};

afterEach(() => {
  vi.unstubAllGlobals();
  clearReconnect();
});

it('connects once and renews access without asking again', async () => {
  const requests = respond(() => Response.json({ accessToken: 'second', expiresIn: 3600 }));
  const requestCode = vi.fn(async () => 'code');
  const access = createDriveSession(requestCode);
  await access.authorize('alice@example.com');
  expect(await access.getToken()).toBe('first');
  expect(await hasDriveSession()).toBe(true);

  const reopened = createDriveSession(requestCode);
  expect(await Promise.all([reopened.getToken(), reopened.getToken()])).toEqual(['second', 'second']);
  expect(requestCode).toHaveBeenCalledOnce();
  expect(requests).toHaveLength(2);
});

it('offers to reconnect only when Google revoked the grant', async () => {
  respond(() => Response.json({ message: '系統忙碌' }, { status: 500 }));
  await expect(createDriveSession(async () => 'code').getToken()).rejects.toMatchObject({ status: 500 });
  expect(useDriveAccess.getState().reconnect).toBeNull();

  respond(() => Response.json({ message: '需要重新連接 Google Drive' }, { status: 401 }));
  await expect(createDriveSession(async () => 'code').getToken()).rejects.toBeInstanceOf(DriveConsentError);
  expect(useDriveAccess.getState().reconnect).not.toBeNull();
});
