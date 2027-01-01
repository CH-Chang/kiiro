import { expect, test as nativeTest, type Page } from '@playwright/test';
import { fakeGoogle } from './fake-google.js';
import { openSettings, test } from './helpers.js';

const releaseUrl = 'https://api.github.com/repos/CH-Chang/kiiro/releases/latest';
const apkUrl = 'https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk';
const server = 'https://kiiro.test';

interface UpdateBridgeState {
  installCalls: string[];
  failNext: boolean;
  emitProgress: (received: number, total: number) => void;
  finishInstall: () => void;
}

nativeTest.use({ bypassCSP: true });

declare global {
  interface Window {
    __updateBridge?: UpdateBridgeState;
  }
}

const mockAndroid = async (page: Page, version: string, credential = 'android-user') => {
  await page.addInitScript(({ installedVersion, userCredential }) => {
    localStorage.setItem('kiiro:permissions', JSON.stringify({ state: { finished: true }, version: 0 }));
    const listeners = new Map<string, (data: unknown) => void>();
    const secrets = new Map<string, string>();
    let seq = 0;
    let resolveInstall: (() => void) | null = null;
    const state: UpdateBridgeState = {
      installCalls: [],
      failNext: false,
      emitProgress(received, total) {
        listeners.forEach((callback, key) => {
          if (key.startsWith('progress:')) callback({ received, total });
        });
      },
      finishInstall() {
        resolveInstall?.();
        resolveInstall = null;
      },
    };
    window.__updateBridge = state;
    (window as unknown as { androidBridge: object }).androidBridge = {};
    (window as unknown as { Capacitor: object }).Capacitor = {
      PluginHeaders: [
        {
          name: 'App',
          methods: [
            { name: 'getInfo', rtype: 'promise' },
            { name: 'addListener', rtype: 'callback' },
            { name: 'removeListener', rtype: 'promise' },
          ],
        },
        {
          name: 'AppUpdate',
          methods: [
            { name: 'install', rtype: 'promise' },
            { name: 'addListener', rtype: 'callback' },
            { name: 'removeListener', rtype: 'promise' },
          ],
        },
        {
          name: 'SecureStorage',
          methods: [
            { name: 'get', rtype: 'promise' },
            { name: 'set', rtype: 'promise' },
            { name: 'remove', rtype: 'promise' },
            { name: 'clear', rtype: 'promise' },
          ],
        },
        {
          name: 'GoogleAuth',
          methods: [
            { name: 'signIn', rtype: 'promise' },
            { name: 'signOut', rtype: 'promise' },
          ],
        },
        {
          name: 'PaymentNotifications',
          methods: [
            { name: 'addListener', rtype: 'callback' },
            { name: 'removeListener', rtype: 'promise' },
            { name: 'takePending', rtype: 'promise' },
            { name: 'status', rtype: 'promise' },
            { name: 'getRules', rtype: 'promise' },
            { name: 'apps', rtype: 'promise' },
          ],
        },
        {
          name: 'LocalNotifications',
          methods: [
            { name: 'checkPermissions', rtype: 'promise' },
            { name: 'getPending', rtype: 'promise' },
            { name: 'cancel', rtype: 'promise' },
            { name: 'schedule', rtype: 'promise' },
          ],
        },
      ],
      nativeCallback(plugin: string, method: string, options: { eventName?: string }, callback: (data: unknown) => void) {
        if (plugin === 'AppUpdate' && method === 'addListener' && options.eventName === 'progress') {
          const id = `progress:${++seq}`;
          listeners.set(id, callback);
          return id;
        }
        return `noop:${++seq}`;
      },
      async nativePromise(plugin: string, method: string, options?: { key?: string; value?: string; prefix?: string; url?: string; callbackId?: string }) {
        if (plugin === 'App' && method === 'getInfo') {
          return { name: 'KIIRO', id: 'app.kiiro.ledger', version: installedVersion, build: '2' };
        }
        if (plugin === 'AppUpdate' && method === 'removeListener') {
          if (options?.callbackId) listeners.delete(options.callbackId);
          return;
        }
        if (plugin === 'AppUpdate' && method === 'install') {
          if (options?.url) state.installCalls.push(options.url);
          if (state.failNext) {
            state.failNext = false;
            throw new Error('下載更新失敗,請稍後再試');
          }
          await new Promise<void>((resolve) => {
            resolveInstall = resolve;
          });
        }
        if (plugin === 'GoogleAuth' && method === 'signIn') return { credential: userCredential };
        if (plugin === 'PaymentNotifications' && method === 'takePending') return {};
        if (plugin === 'PaymentNotifications' && method === 'status') return { listening: false, canPrompt: false };
        if (plugin === 'PaymentNotifications' && method === 'getRules') return { rules: [] };
        if (plugin === 'PaymentNotifications' && method === 'apps') return { apps: [] };
        if (plugin === 'LocalNotifications' && method === 'checkPermissions') return { display: 'denied' };
        if (plugin === 'LocalNotifications' && method === 'getPending') return { notifications: [] };
        if (plugin === 'SecureStorage' && method === 'get') {
          return { value: options?.key ? (secrets.get(options.key) ?? null) : null };
        }
        if (plugin === 'SecureStorage' && method === 'set' && options?.key && options.value !== undefined) {
          secrets.set(options.key, options.value);
        }
        if (plugin === 'SecureStorage' && method === 'remove' && options?.key) {
          secrets.delete(options.key);
        }
        if (plugin === 'SecureStorage' && method === 'clear' && options?.prefix) {
          for (const key of [...secrets.keys()]) {
            if (key.startsWith(options.prefix)) secrets.delete(key);
          }
        }
      },
    };
  }, { installedVersion: version, userCredential: credential });
};

test('shows the app version in settings without update button on web', async ({ page }) => {
  await openSettings(page, '關於');
  await expect(page.getByText(/^版本 v\d+\.\d+\.\d+/)).toBeVisible();
  await expect(page.getByRole('button', { name: '檢查更新' })).toHaveCount(0);
});

nativeTest('prompts on Android startup, shows download progress, retries on failure and dismisses', async ({ page }) => {
  await mockAndroid(page, 'v1.0.2');
  await page.route(releaseUrl, (route) =>
    route.fulfill({
      json: {
        tag_name: 'v1.0.5',
        body: '新增自動更新',
        assets: [{ name: 'kiiro-v1.0.5.apk', browser_download_url: apkUrl }],
      },
    }),
  );

  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: '有新版本' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('目前版本 v1.0.2，可更新至 v1.0.5。')).toBeVisible();
  await expect(dialog.getByText('新增自動更新')).toBeVisible();

  await page.evaluate(() => {
    window.__updateBridge!.failNext = true;
  });
  await dialog.getByRole('button', { name: '立即更新' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('下載更新失敗,請稍後再試');

  await dialog.getByRole('button', { name: '重試' }).click();
  await page.waitForFunction(() => window.__updateBridge!.installCalls.length === 2);
  await page.evaluate(() => window.__updateBridge!.emitProgress(50, 100));
  await expect(dialog.getByText('下載中 50%')).toBeVisible();
  await page.evaluate(() => window.__updateBridge!.finishInstall());
  await expect(dialog.getByText('下載中 50%')).toHaveCount(0);

  const calls = await page.evaluate(() => window.__updateBridge!.installCalls);
  expect(calls).toEqual([apkUrl, apkUrl]);

  await dialog.getByRole('button', { name: '稍後' }).click();
  await expect(dialog).toHaveCount(0);
});

nativeTest('checks for updates manually from Android settings', async ({ page }) => {
  const userName = `user${crypto.randomUUID().slice(0, 8)}`;
  await mockAndroid(page, 'v1.0.5', userName);
  let mode: 'latest' | 'newer' | 'error' = 'latest';
  await page.route(releaseUrl, (route) => {
    if (mode === 'error') return route.fulfill({ status: 500 });
    return route.fulfill({
      json: {
        tag_name: mode === 'newer' ? 'v1.0.6' : 'v1.0.5',
        assets: [{ name: 'kiiro.apk', browser_download_url: apkUrl }],
      },
    });
  });
  await page.route(`${server}/**`, async (route) => {
    const url = route.request().url().replace(server, 'http://localhost:4173');
    await route.fulfill({ response: await route.fetch({ url }) });
  });
  await fakeGoogle(page, userName);

  await page.goto('/');
  await page.getByLabel('伺服器網址').fill('kiiro.test/api');
  await page.getByRole('button', { name: '測試並繼續' }).click();
  await page.getByRole('button', { name: '使用 Google 登入' }).click();
  await expect(page.getByRole('button', { name: '今天' })).toBeVisible();

  await openSettings(page, '關於');
  await expect(page.getByText('版本 v1.0.5')).toBeVisible();
  await expect(page.getByRole('link', { name: '下載 Android App', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: '檢查更新' }).click();
  await expect(page.getByText('已是最新版本')).toBeVisible();

  mode = 'error';
  await page.getByRole('button', { name: '檢查更新' }).click();
  await expect(page.getByRole('alert')).toHaveText('檢查更新失敗,請稍後再試');

  mode = 'newer';
  await page.getByRole('button', { name: '檢查更新' }).click();
  const dialog = page.getByRole('dialog', { name: '有新版本' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('目前版本 v1.0.5，可更新至 v1.0.6。')).toBeVisible();
});
