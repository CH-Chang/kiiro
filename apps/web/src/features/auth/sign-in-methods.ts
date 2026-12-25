import { createTokenSource, loadGoogle } from '../../app/google-identity.js';
import { fetchConfig } from '../../app/server-gateway.js';
import { GoogleAuth, isNative } from '../../platform/native-plugins.js';
import { isStandalone } from '../../platform/runtime.js';
import { useConnection } from '../../stores/connection.js';

export interface SignInMethods {
  hasServer: boolean;
  createDriveToken?: () => () => Promise<string>;
  requestCredential?: () => Promise<string>;
  renderButton?: (element: HTMLElement, onCredential: (credential: string) => void) => void;
}

const nativeTokenLifetime = 50 * 60 * 1000;

function createNativeDriveToken() {
  let token: Promise<string> | undefined;
  let expiresAt = 0;
  return () => {
    if (!token || Date.now() >= expiresAt) {
      expiresAt = Date.now() + nativeTokenLifetime;
      token = GoogleAuth.authorizeDrive().then(({ accessToken }) => accessToken);
      token.catch(() => {
        token = undefined;
      });
    }
    return token;
  };
}

async function loadNativeMethods(): Promise<SignInMethods> {
  if (useConnection.getState().mode === 'drive') return { hasServer: false, createDriveToken: createNativeDriveToken };
  const clientId = await fetchConfig();
  if (!clientId) throw new Error('伺服器尚未設定 Google 登入');
  return { hasServer: true, requestCredential: async () => (await GoogleAuth.signIn({ clientId })).credential };
}

async function loadWebMethods(): Promise<SignInMethods> {
  const mode = isStandalone ? useConnection.getState().mode : null;
  const [google, serverClientId] = await Promise.all([
    loadGoogle(),
    mode === 'drive' ? undefined : fetchConfig().catch((error) => (mode ? Promise.reject(error) : undefined)),
  ]);
  const clientId = serverClientId ?? import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error('尚未設定 Google 登入');
  return {
    hasServer: Boolean(serverClientId),
    createDriveToken: mode === 'server' ? undefined : () => createTokenSource(google, clientId),
    renderButton: (element, onCredential) => {
      google.id.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
      google.id.renderButton(element, { theme: 'outline', size: 'large', width: 288, text: 'signin_with' });
    },
  };
}

export const loadSignInMethods = isNative ? loadNativeMethods : loadWebMethods;
