import type { GetAccessToken } from '@kiiro/storage/google-sheets';
import { requireReconnect } from '../stores/drive-access.js';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
}

export interface GoogleAccounts {
  id: {
    initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
    renderButton(element: HTMLElement, options: Record<string, unknown>): void;
    disableAutoSelect(): void;
  };
  oauth2: {
    initTokenClient(options: {
      client_id: string;
      scope: string;
      login_hint?: string;
      callback: (response: TokenResponse) => void;
      error_callback: (error: { type: string }) => void;
    }): { requestAccessToken(options?: { prompt?: string }): void };
    initCodeClient(options: {
      client_id: string;
      scope: string;
      login_hint?: string;
      callback: (response: { code?: string }) => void;
      error_callback: (error: { type: string }) => void;
    }): { requestCode(): void };
    hasGrantedAllScopes(response: TokenResponse, scope: string): boolean;
  };
}

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts };
  }
}

let loading: Promise<GoogleAccounts> | undefined;

export const loadGoogle = () =>
  (loading ??= new Promise<GoogleAccounts>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve(window.google!.accounts);
    script.onerror = () => {
      loading = undefined;
      reject(new Error('無法載入 Google 登入服務'));
    };
    document.head.append(script);
  }));

const driveScope = 'https://www.googleapis.com/auth/drive.file';

export interface DriveAccess {
  authorize: (email?: string) => Promise<void>;
  getToken: GetAccessToken;
}

const explainFailure = ({ type }: { type: string }) =>
  new Error(type === 'popup_failed_to_open' ? '瀏覽器擋住了授權視窗,請允許彈出視窗' : '尚未完成 Google Drive 授權');

export const requestCode = (google: GoogleAccounts, clientId: string, email?: string) =>
  new Promise<string>((resolve, reject) => {
    google.oauth2
      .initCodeClient({
        client_id: clientId,
        scope: driveScope,
        login_hint: email,
        callback: ({ code }) => (code ? resolve(code) : reject(new Error('需要授權 Google Drive 才能繼續'))),
        error_callback: (error) => reject(explainFailure(error)),
      })
      .requestCode();
  });

export function createWebDriveAccess(google: GoogleAccounts, clientId: string): DriveAccess {
  let token = '';
  let expiresAt = 0;

  const authorize = (email?: string) =>
    new Promise<void>((resolve, reject) => {
      google.oauth2
        .initTokenClient({
          client_id: clientId,
          scope: driveScope,
          login_hint: email,
          callback: (response) => {
            if (!response.access_token || !google.oauth2.hasGrantedAllScopes(response, driveScope)) {
              return reject(new Error('需要授權 Google Drive 才能繼續'));
            }
            token = response.access_token;
            expiresAt = Date.now() + (Number(response.expires_in) - 60) * 1000;
            resolve();
          },
          error_callback: (error) => reject(explainFailure(error)),
        })
        .requestAccessToken({ prompt: '' });
    });

  return {
    authorize,
    async getToken(rejected) {
      if (Date.now() < expiresAt && token !== rejected) return token;
      expiresAt = 0;
      requireReconnect(authorize);
      throw new Error('需要重新連接 Google Drive');
    },
  };
}
