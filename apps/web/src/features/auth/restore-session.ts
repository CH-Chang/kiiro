import { GoogleApiError } from '@kiiro/storage/google-sheets';
import { createDriveSession, hasDriveSession } from '../../app/drive-session.js';
import { renewServerSession, RequestError, serverGateway } from '../../app/server-gateway.js';
import { isNative } from '../../platform/native-plugins.js';
import { isStandalone } from '../../platform/runtime.js';
import { useConnection } from '../../stores/connection.js';
import { DriveConsentError } from '../../stores/drive-access.js';
import { useSession } from '../../stores/session.js';
import { createNativeDriveAccess, prepareDriveClient, requestDriveCode } from './sign-in-methods.js';

const isSignedOut = (error: unknown) =>
  error instanceof DriveConsentError ||
  ((error instanceof RequestError || error instanceof GoogleApiError) && [401, 403].includes(error.status));

async function restoreDrive() {
  if (!isNative && !(await hasDriveSession())) return useSession.getState().close();
  const { getToken } = isNative ? createNativeDriveAccess() : createDriveSession(requestDriveCode);
  await getToken();
  if (!isNative) void prepareDriveClient().catch(() => undefined);
  const { openDrive } = await import('../../app/drive-gateway.js');
  const { user, gateway } = await openDrive(getToken);
  useSession.getState().open(user, gateway, 'drive');
}

async function restoreServer() {
  const user = await serverGateway.users.profile();
  await renewServerSession().catch(() => undefined);
  useSession.getState().open(user, serverGateway, 'server');
}

export async function restoreSession() {
  const { mode, driveOpened } = useConnection.getState();
  if (isStandalone && !mode) return;
  try {
    if (driveOpened) await restoreDrive();
    else if (mode === 'drive') useSession.getState().close();
    else await restoreServer();
  } catch (error) {
    if (error instanceof TypeError) throw new Error('無法連線,請檢查網路後重試');
    if (!isSignedOut(error)) throw error;
    useSession.getState().close();
  }
}
