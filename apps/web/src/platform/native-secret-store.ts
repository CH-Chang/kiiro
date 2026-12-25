import type { SecretStore } from '../features/cards/card-secrets.js';
import { SecureStorage } from './native-plugins.js';

const prefix = 'card:';

export const nativeSecretStore: SecretStore = {
  async read(cardId) {
    const { value } = await SecureStorage.get({ key: prefix + cardId });
    return value === null ? null : JSON.parse(value);
  },
  write: (cardId, secrets) => SecureStorage.set({ key: prefix + cardId, value: JSON.stringify(secrets) }),
  clear: () => SecureStorage.clear({ prefix }),
};
