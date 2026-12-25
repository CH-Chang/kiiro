interface TokenResponse {
  access_token?: string;
  expires_in?: number;
}

interface GoogleAccounts {
  id: {
    initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
    renderButton(element: HTMLElement, options: Record<string, unknown>): void;
    disableAutoSelect(): void;
  };
  oauth2: {
    initTokenClient(options: {
      client_id: string;
      scope: string;
      callback: (response: TokenResponse) => void;
      error_callback: () => void;
    }): { requestAccessToken(options?: { prompt?: string }): void };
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

export function createTokenSource(google: GoogleAccounts, clientId: string) {
  let token = '';
  let expiresAt = 0;
  let pending: Promise<string> | null = null;

  const refresh = () =>
    new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error('需要重新授權 Google Drive'));
      google.oauth2
        .initTokenClient({
          client_id: clientId,
          scope: 'https://www.googleapis.com/auth/drive.file',
          callback: ({ access_token, expires_in = 0 }) => {
            if (!access_token) return fail();
            token = access_token;
            expiresAt = Date.now() + (expires_in - 60) * 1000;
            resolve(token);
          },
          error_callback: fail,
        })
        .requestAccessToken({ prompt: '' });
    });

  return async () => {
    if (Date.now() < expiresAt) return token;
    pending ??= refresh().finally(() => {
      pending = null;
    });
    return pending;
  };
}
