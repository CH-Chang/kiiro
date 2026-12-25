import { importSigningKey } from '@kiiro/core/signing';
import { createDatabase, settle } from './indexed-db.js';
import { isNative, SecureStorage } from './native-plugins.js';

interface IssuedCredentials {
  server: string;
  signingKey: string;
  token?: string;
}

interface SessionCredentials {
  server: string;
  signingKey: CryptoKey;
  token?: string;
}

const name = 'session-credentials';
const table = createDatabase('kiiro-session', ['keys']);
let cached: Promise<SessionCredentials | null> | undefined;

const unlock = async ({ server, signingKey, token }: IssuedCredentials): Promise<SessionCredentials> => ({
  server,
  signingKey: await importSigningKey(signingKey),
  token,
});

async function readNative() {
  const { value } = await SecureStorage.get({ key: name });
  return value ? unlock(JSON.parse(value)) : null;
}

const readWeb = async () =>
  (await settle<SessionCredentials | undefined>((await table('keys')).get(name))) ?? null;

export async function readSessionCredentials(server: string): Promise<SessionCredentials | null> {
  const credentials = await (isNative ? (cached ??= readNative()) : readWeb());
  return credentials?.server === server ? credentials : null;
}

export async function saveSessionCredentials(issued: IssuedCredentials) {
  if (isNative) {
    await SecureStorage.set({ key: name, value: JSON.stringify(issued) });
    cached = unlock(issued);
    return;
  }
  const credentials = await unlock(issued);
  await settle((await table('keys', 'readwrite')).put(credentials, name));
}

export async function clearSessionCredentials() {
  if (isNative) {
    await SecureStorage.remove({ key: name });
    cached = undefined;
    return;
  }
  await settle((await table('keys', 'readwrite')).delete(name));
}
