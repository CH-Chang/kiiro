import { GoogleAuth, isNative } from '../platform/native-plugins.js';
import { driveCredentials, sessionCredentials } from '../platform/session-credentials.js';
import { useConnection } from '../stores/connection.js';
import { clearReconnect } from '../stores/drive-access.js';
import { usePreferences } from '../stores/preferences.js';
import { useSession } from '../stores/session.js';
import { queryClient } from './query-client.js';
import { endServerSession } from './server-gateway.js';

export async function signOut() {
  const { session, close } = useSession.getState();
  if (session.status === 'signed-in' && session.source === 'server') await endServerSession();
  if (isNative) await GoogleAuth.signOut();
  else window.google?.accounts.id.disableAutoSelect();
  await driveCredentials.clear();
  useConnection.getState().setDriveOpened(false);
  usePreferences.getState().reset();
  clearReconnect();
  close();
  queryClient.clear();
}

export async function changeConnection() {
  if (useSession.getState().session.status === 'signed-in') await signOut();
  if (isNative) await (await import('../features/registration/schedule-reminders.js')).scheduleReminders([]);
  await Promise.all([sessionCredentials.clear(), driveCredentials.clear()]);
  useConnection.getState().setDriveOpened(false);
  useConnection.getState().disconnect();
  useSession.getState().close();
}
