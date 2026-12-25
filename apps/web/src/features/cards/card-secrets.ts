import { createDatabase, settle } from '../../platform/indexed-db.js';

export interface CardSecrets {
  lastFour: string;
  expiry: string;
}

export interface SecretStore {
  read(cardId: string): Promise<CardSecrets | null>;
  write(cardId: string, secrets: CardSecrets): Promise<void>;
  clear(): Promise<void>;
}

interface SealedSecret {
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
}

const table = createDatabase('kiiro-secrets', ['keys', 'secrets']);

async function loadKey(): Promise<CryptoKey> {
  const existing = await settle<CryptoKey | undefined>((await table('keys')).get('main'));
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const keys = await table('keys', 'readwrite');
  const raced = await settle<CryptoKey | undefined>(keys.get('main'));
  if (raced) return raced;
  await settle(keys.put(key, 'main'));
  return key;
}

const algorithm = (cardId: string, iv: Uint8Array<ArrayBuffer>) => ({
  name: 'AES-GCM',
  iv,
  additionalData: new TextEncoder().encode(cardId),
});

export const webSecretStore: SecretStore = {
  async read(cardId) {
    const sealed = await settle<SealedSecret | undefined>((await table('secrets')).get(cardId));
    if (!sealed) return null;
    const plain = await crypto.subtle.decrypt(algorithm(cardId, sealed.iv), await loadKey(), sealed.data);
    return JSON.parse(new TextDecoder().decode(plain));
  },
  async write(cardId, secrets) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(secrets));
    const data = await crypto.subtle.encrypt(algorithm(cardId, iv), await loadKey(), plain);
    await settle((await table('secrets', 'readwrite')).put({ iv, data }, cardId));
  },
  async clear() {
    await settle((await table('secrets', 'readwrite')).clear());
    await settle((await table('keys', 'readwrite')).clear());
  },
};
