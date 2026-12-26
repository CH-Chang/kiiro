import { beforeEach, expect, it, vi } from 'vitest';

const load = async (stored?: object) => {
  vi.resetModules();
  const items = new Map(stored ? [['kiiro:app-lock', JSON.stringify(stored)]] : []);
  const localStorage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
  vi.stubGlobal('window', { localStorage });
  return (await import('../src/stores/app-lock.js')).useAppLock.getState();
};

beforeEach(() => void vi.unstubAllGlobals());

it('allows screenshots until they are turned off', async () => {
  expect(await load()).toMatchObject({ enabled: false, allowScreenshots: true });
});

it('keeps blocking screenshots for people who already use the app lock', async () => {
  expect(await load({ state: { enabled: true }, version: 0 })).toMatchObject({ enabled: true, allowScreenshots: false });
  expect(await load({ state: { enabled: false }, version: 0 })).toMatchObject({ enabled: false, allowScreenshots: true });
});
