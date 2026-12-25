import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createWebDriveAccess } from '../src/app/google-identity.js';
import { clearReconnect, useDriveAccess } from '../src/stores/drive-access.js';

type Google = Parameters<typeof createWebDriveAccess>[0];
type Options = Parameters<Google['oauth2']['initTokenClient']>[0];

function open(respond: (options: Options, count: number) => void) {
  const requests: Options[] = [];
  const google = {
    oauth2: {
      initTokenClient: (options: Options) => ({ requestAccessToken: () => respond(options, requests.push(options)) }),
      hasGrantedAllScopes: (response: { scope?: string }) => response.scope !== '',
    },
  } as unknown as Google;
  return { access: createWebDriveAccess(google, 'client'), requests };
}

const grant = (options: Options, count: number) => options.callback({ access_token: `token${count}`, expires_in: 3600 });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  clearReconnect();
});

it('asks the user to reconnect instead of opening a window in the background', async () => {
  const { access, requests } = open(grant);
  await access.authorize();
  expect(await access.getToken()).toBe('token1');

  vi.advanceTimersByTime(3_600_000);
  await expect(access.getToken()).rejects.toThrow('需要重新連接');
  expect(requests).toHaveLength(1);

  await useDriveAccess.getState().reconnect!('alice@example.com');
  expect(requests[1].login_hint).toBe('alice@example.com');
  expect(await access.getToken()).toBe('token2');
});

it('stops using a token that Google rejected', async () => {
  const { access } = open(grant);
  await access.authorize();
  await expect(access.getToken('token1')).rejects.toThrow('需要重新連接');
  await expect(access.getToken()).rejects.toThrow('需要重新連接');
});

it('explains a blocked window and a missing permission', async () => {
  const blocked = open((options) => options.error_callback({ type: 'popup_failed_to_open' }));
  await expect(blocked.access.authorize()).rejects.toThrow('請允許彈出視窗');
  const denied = open((options) => options.callback({ access_token: 'token', scope: '' } as never));
  await expect(denied.access.authorize()).rejects.toThrow('需要授權 Google Drive');
});
