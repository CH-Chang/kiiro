import { importSigningKey } from '@kiiro/core/signing';
import { createDatabase, settle } from './indexed-db.js';
import { isNative, SecureStorage } from './native-plugins.js';

export interface IssuedCredentials {
  server: string;
  signingKey: string;
  token?: string;
}

interface Credentials {
  server: string;
  signingKey: CryptoKey;
  token?: string;
  issuedAt: number;
}

type StoredCredentials = IssuedCredentials & Pick<Credentials, 'issuedAt'>;

const table = createDatabase('kiiro-session', ['keys']);

const unlock = async (stored: StoredCredentials): Promise<Credentials> => ({
  ...stored,
  signingKey: await importSigningKey(stored.signingKey),
});

function createCredentialStore(name: string) {
  let cached: Promise<Credentials | null> | undefined;

  const readNative = async () => {
    const { value } = await SecureStorage.get({ key: name });
    return value ? unlock(JSON.parse(value)) : null;
  };

  const readWeb = async () => (await settle<Credentials | undefined>((await table('keys')).get(name))) ?? null;

  return {
    async read(server: string): Promise<Credentials | null> {
      const credentials = await (isNative ? (cached ??= readNative()) : readWeb());
      return credentials?.server === server ? credentials : null;
    },

    async save({ server, signingKey, token }: IssuedCredentials) {
      const stored = { server, signingKey, token, issuedAt: Date.now() };
      if (isNative) {
        await SecureStorage.set({ key: name, value: JSON.stringify(stored) });
        cached = unlock(stored);
        return;
      }
      const credentials = await unlock(stored);
      await settle((await table('keys', 'readwrite')).put(credentials, name));
    },

    async clear() {
      if (isNative) {
        await SecureStorage.remove({ key: name });
        cached = undefined;
        return;
      }
      await settle((await table('keys', 'readwrite')).delete(name));
    },
  };
}

export type CredentialStore = ReturnType<typeof createCredentialStore>;

export const sessionCredentials = createCredentialStore('session-credentials');
export const driveCredentials = createCredentialStore('drive-credentials');
