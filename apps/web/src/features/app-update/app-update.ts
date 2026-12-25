import { App } from '@capacitor/app';
import { isNative } from '../../platform/native-plugins.js';

const releaseApi = 'https://api.github.com/repos/CH-Chang/kiiro/releases/latest';

interface GitHubAsset {
  name?: unknown;
  browser_download_url?: unknown;
}

interface GitHubRelease {
  tag_name?: unknown;
  body?: unknown;
  assets?: GitHubAsset[];
}

export interface AppUpdateInfo {
  version: string;
  downloadUrl: string;
  notes: string;
}

function parseVersion(value: string) {
  const clean = value.trim().replace(/^[vV]/, '').split(/[-+]/, 1)[0];
  if (!clean) return null;
  const parts = clean.split('.');
  if (!parts.every((part) => /^\d+$/.test(part))) return null;
  return parts.map(Number);
}

export function isNewerVersion(current: string, latest: string) {
  const from = parseVersion(current);
  const to = parseVersion(latest);
  if (!from || !to) return false;
  const length = Math.max(from.length, to.length);
  for (let index = 0; index < length; index += 1) {
    const diff = (to[index] ?? 0) - (from[index] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

export const formatVersion = (version: string) => {
  const trimmed = version.trim();
  return /^[vV]/.test(trimmed) ? trimmed : `v${trimmed}`;
};

export async function getCurrentVersion() {
  if (isNative) return (await App.getInfo()).version;
  return __APP_VERSION__;
}

export async function checkForAppUpdate(currentVersion: string, fetcher: typeof fetch = fetch): Promise<AppUpdateInfo | null> {
  const response = await fetcher(releaseApi, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error('檢查更新失敗,請稍後再試');
  const release = (await response.json()) as GitHubRelease;
  if (typeof release.tag_name !== 'string' || !isNewerVersion(currentVersion, release.tag_name)) return null;
  const apk = release.assets?.find(
    (asset): asset is { name: string; browser_download_url: string } =>
      typeof asset.name === 'string' && asset.name.endsWith('.apk') && typeof asset.browser_download_url === 'string',
  );
  if (!apk) return null;
  return {
    version: release.tag_name,
    downloadUrl: apk.browser_download_url,
    notes: typeof release.body === 'string' ? release.body.trim() : '',
  };
}
