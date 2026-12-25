import { GoogleAuth, isNative } from '../platform/native-plugins.js';
import { clearSessionCredentials } from '../platform/session-credentials.js';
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
  usePreferences.getState().reset();
  clearReconnect();
  close();
  queryClient.clear();
}

export async function changeConnection() {
  if (useSession.getState().session.status === 'signed-in') await signOut();
  await clearSessionCredentials();
  useConnection.getState().disconnect();
}
