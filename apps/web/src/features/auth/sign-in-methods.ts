import type { GetAccessToken } from '@kiiro/storage/google-sheets';
import { createWebDriveAccess, loadGoogle, type DriveAccess } from '../../app/google-identity.js';
import { fetchConfig } from '../../app/server-gateway.js';
import { GoogleAuth, isNative } from '../../platform/native-plugins.js';
import { isStandalone } from '../../platform/runtime.js';
import { useConnection } from '../../stores/connection.js';

export interface SignInMethods {
  hasServer: boolean;
  createDriveAccess?: () => DriveAccess;
  requestCredential?: () => Promise<string>;
  renderButton?: (element: HTMLElement, onCredential: (credential: string) => void) => void;
}

function createNativeDriveAccess(): DriveAccess {
  let pending: Promise<string> | null = null;
  const getToken: GetAccessToken = (rejectedToken) =>
    (pending ??= GoogleAuth.authorizeDrive({ rejectedToken })
      .then(({ accessToken }) => accessToken)
      .finally(() => {
        pending = null;
      }));
  return { authorize: async () => void (await getToken()), getToken };
}

async function loadNativeMethods(): Promise<SignInMethods> {
  if (useConnection.getState().mode === 'drive') return { hasServer: false, createDriveAccess: createNativeDriveAccess };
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
    createDriveAccess: mode === 'server' ? undefined : () => createWebDriveAccess(google, clientId),
    renderButton: (element, onCredential) => {
      google.id.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
      google.id.renderButton(element, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        width: '288',
        text: 'signin_with',
        locale: 'zh_TW',
      });
    },
  };
}

export const loadSignInMethods = isNative ? loadNativeMethods : loadWebMethods;
