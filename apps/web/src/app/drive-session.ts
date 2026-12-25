import { isStandalone } from '../platform/runtime.js';
import { driveCredentials } from '../platform/session-credentials.js';
import { DriveConsentError, requireReconnect } from '../stores/drive-access.js';
import type { DriveAccess } from './google-identity.js';
import { callServer, request, RequestError } from './server-gateway.js';

interface Access {
  accessToken: string;
  expiresIn: number;
}

interface Connection extends Access {
  session: { token: string; signingKey: string } | null;
}

export const driveServer = isStandalone ? (import.meta.env.VITE_API_URL ?? '') : '';

export const hasDriveSession = async () => (await driveCredentials.read(driveServer)) !== null;

export function createDriveSession(requestCode: (email?: string) => Promise<string>): DriveAccess {
  let token = '';
  let expiresAt = 0;
  let pending: Promise<string> | null = null;

  const keep = ({ accessToken, expiresIn }: Access) => {
    token = accessToken;
    expiresAt = Date.now() + (expiresIn - 60) * 1000;
    return token;
  };

  const authorize = async (email?: string) => {
    const { session, ...access } = await request<Connection>(driveServer, 'drive/connect', {
      method: 'POST',
      body: JSON.stringify({ code: await requestCode(email) }),
    });
    if (session) await driveCredentials.save({ ...session, server: driveServer });
    else await driveCredentials.clear();
    keep(access);
  };

  const renew = async () => {
    try {
      return keep(await callServer<Access>('drive/token', '[]', { credentials: driveCredentials, server: driveServer }));
    } catch (error) {
      if (!(error instanceof RequestError) || error.status !== 401) throw error;
      requireReconnect(authorize);
      throw new DriveConsentError();
    }
  };

  return {
    authorize,
    async getToken(rejected) {
      if (Date.now() < expiresAt && token !== rejected) return token;
      expiresAt = 0;
      pending ??= renew().finally(() => {
        pending = null;
      });
      return pending;
    },
  };
}
