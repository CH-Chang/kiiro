import type { GetAccessToken } from '@kiiro/storage/google-sheets';
import { createDriveSession, driveServer } from '../../app/drive-session.js';
import { createWebDriveAccess, loadGoogle, requestCode, type DriveAccess } from '../../app/google-identity.js';
import { fetchConfig } from '../../app/server-gateway.js';
import { GoogleAuth, isNative } from '../../platform/native-plugins.js';
import { isStandalone } from '../../platform/runtime.js';
import { useConnection } from '../../stores/connection.js';
import { DriveConsentError, requireReconnect } from '../../stores/drive-access.js';

export interface SignInMethods {
  hasServer: boolean;
  createDriveAccess?: () => DriveAccess;
  requestCredential?: () => Promise<string>;
  renderButton?: (element: HTMLElement, onCredential: (credential: string) => void) => void;
}

export function createNativeDriveAccess(): DriveAccess {
  let pending: Promise<string> | null = null;
  const authorize = async () => void (await GoogleAuth.authorizeDrive({ interactive: true }));
  const getToken: GetAccessToken = (rejectedToken) =>
    (pending ??= GoogleAuth.authorizeDrive({ interactive: false, rejectedToken })
      .then(
        ({ accessToken }) => accessToken,
        (error) => {
          if (error.code !== 'consent-required') throw error;
          requireReconnect(authorize);
          throw new DriveConsentError();
        },
      )
      .finally(() => {
        pending = null;
      }));
  return { authorize, getToken };
}

async function loadDriveClient() {
  const [google, config] = await Promise.all([loadGoogle(), fetchConfig(driveServer).catch(() => null)]);
  const clientId = config?.googleClientId ?? import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error('尚未設定 Google 登入');
  return { google, clientId, hasSessions: Boolean(config?.driveSessions) };
}

let driveClient: ReturnType<typeof loadDriveClient> | undefined;

export const prepareDriveClient = () =>
  (driveClient ??= loadDriveClient().catch((error) => {
    driveClient = undefined;
    throw error;
  }));

export async function requestDriveCode(email?: string) {
  const { google, clientId } = await prepareDriveClient();
  return requestCode(google, clientId, email);
}

async function loadDriveAccess() {
  const { google, clientId, hasSessions } = await prepareDriveClient();
  return () => (hasSessions ? createDriveSession(requestDriveCode) : createWebDriveAccess(google, clientId));
}

async function loadNativeMethods(): Promise<SignInMethods> {
  if (useConnection.getState().mode === 'drive') return { hasServer: false, createDriveAccess: createNativeDriveAccess };
  const clientId = (await fetchConfig())?.googleClientId;
  if (!clientId) throw new Error('伺服器尚未設定 Google 登入');
  return { hasServer: true, requestCredential: async () => (await GoogleAuth.signIn({ clientId })).credential };
}

async function loadWebMethods(): Promise<SignInMethods> {
  const mode = isStandalone ? useConnection.getState().mode : null;
  if (mode === 'drive') return { hasServer: false, createDriveAccess: await loadDriveAccess() };
  const [google, config] = await Promise.all([
    loadGoogle(),
    fetchConfig().catch((error) => (mode ? Promise.reject(error) : null)),
  ]);
  const clientId = config?.googleClientId;
  if (mode && !clientId) throw new Error('伺服器尚未設定 Google 登入');
  return {
    hasServer: Boolean(clientId),
    createDriveAccess: mode ? undefined : await loadDriveAccess(),
    renderButton: (element, onCredential) => {
      google.id.initialize({ client_id: clientId!, callback: ({ credential }) => onCredential(credential) });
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
