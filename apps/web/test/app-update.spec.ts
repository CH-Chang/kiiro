import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkForAppUpdate, formatVersion, getCurrentVersion, isNewerVersion } from '../src/features/app-update/app-update.js';

const runtime = vi.hoisted(() => ({ isNative: true }));
const getInfo = vi.hoisted(() => vi.fn(async () => ({ version: 'v1.2.3', build: '12', id: 'app.kiiro.ledger', name: 'KIIRO' })));

vi.mock('../src/platform/native-plugins.js', () => ({
  get isNative() {
    return runtime.isNative;
  },
}));

vi.mock('@capacitor/app', () => ({ App: { getInfo } }));

afterEach(() => {
  runtime.isNative = true;
  getInfo.mockClear();
  vi.unstubAllGlobals();
});

describe('app update', () => {
  it.each([
    ['1.0', 'v1.0.1', true],
    ['v1.0.2', 'v1.0.10', true],
    ['v1.0.4', 'v1.1.0', true],
    ['v1.0.4', 'v2.0.0', true],
    ['v1.0.4', 'v1.0.5-beta.1', true],
    ['v1.0.4', 'v1.0.4', false],
    ['1.0.4', 'v1.0.4', false],
    ['v1.0.10', 'v1.0.4', false],
    ['v1.0.0', '1.0', false],
    ['invalid', 'v1.0.1', false],
    ['v1.0.1', 'invalid', false],
  ])('compares %s -> %s as %s', (current, latest, expected) => {
    expect(isNewerVersion(current, latest)).toBe(expected);
  });

  it('formats version with a single v prefix', () => {
    expect(formatVersion('1.0.4')).toBe('v1.0.4');
    expect(formatVersion('v1.0.4')).toBe('v1.0.4');
    expect(formatVersion('V2.0.0')).toBe('V2.0.0');
  });

  it('reads version from native app info on Android and build define on web', async () => {
    expect(await getCurrentVersion()).toBe('v1.2.3');
    expect(getInfo).toHaveBeenCalledTimes(1);

    runtime.isNative = false;
    vi.stubGlobal('__APP_VERSION__', '2.0.0');
    expect(await getCurrentVersion()).toBe('2.0.0');
    expect(getInfo).toHaveBeenCalledTimes(1);
  });

  it('returns update info when a newer release includes an apk', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        tag_name: 'v1.0.5',
        body: '  修復問題  ',
        assets: [
          { name: 'notes.txt', browser_download_url: 'https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/notes.txt' },
          { name: 'kiiro-v1.0.5.apk', browser_download_url: 'https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk' },
        ],
      }),
    );
    const update = await checkForAppUpdate('v1.0.4', fetcher);
    expect(fetcher).toHaveBeenCalledWith('https://api.github.com/repos/CH-Chang/kiiro/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' },
    });
    expect(update).toEqual({
      version: 'v1.0.5',
      downloadUrl: 'https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk',
      notes: '修復問題',
    });
  });

  it('handles missing release notes', async () => {
    const update = await checkForAppUpdate('v1.0.4', async () =>
      Response.json({
        tag_name: 'v1.0.5',
        assets: [{ name: 'kiiro-v1.0.5.apk', browser_download_url: 'https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk' }],
      }),
    );
    expect(update?.notes).toBe('');
  });

  it('returns null when up to date, missing apk, or missing tag', async () => {
    expect(await checkForAppUpdate('v1.0.5', async () => Response.json({ tag_name: 'v1.0.5', assets: [] }))).toBeNull();
    expect(
      await checkForAppUpdate('v1.0.4', async () =>
        Response.json({ tag_name: 'v1.0.5', assets: [{ name: 'sum.txt', browser_download_url: 'https://example.com' }] }),
      ),
    ).toBeNull();
    expect(await checkForAppUpdate('v1.0.4', async () => Response.json({}))).toBeNull();
  });

  it('throws when the release request fails', async () => {
    await expect(checkForAppUpdate('v1.0.4', async () => new Response(null, { status: 404 }))).rejects.toThrow('檢查更新失敗,請稍後再試');
  });
});
