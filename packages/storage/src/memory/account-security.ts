import { attemptWindow, maxAttempts, type AccountSecurity, type Passkey } from '@kiiro/core';

const blank = { signedOutAt: 0, totpSecret: null as string | null, totpStep: 0, attempts: 0, attemptsSince: 0 };

export function createMemoryAccountSecurity(): AccountSecurity {
  const accounts = new Map<string, typeof blank>();
  const recoveryCodes = new Map<string, Set<string>>();
  const passkeys = new Map<string, Passkey>();
  const accountOf = (userId: string) => accounts.get(userId) ?? blank;
  const update = (userId: string, changes: Partial<typeof blank>) => accounts.set(userId, { ...accountOf(userId), ...changes });

  return {
    signedOutAt: async (userId) => accountOf(userId).signedOutAt,
    async signOutEverywhere(userId, signedOutAt) {
      update(userId, { signedOutAt });
    },
    totpSecret: async (userId) => accountOf(userId).totpSecret,
    async enableTotp(userId, totpSecret, totpStep) {
      if (accountOf(userId).totpSecret) return false;
      update(userId, { totpSecret, totpStep });
      return true;
    },
    async disableTotp(userId) {
      update(userId, { totpSecret: null });
      recoveryCodes.delete(userId);
      for (const passkey of passkeys.values()) if (passkey.userId === userId) passkeys.delete(passkey.id);
    },
    async claimTotpStep(userId, totpStep) {
      if (accountOf(userId).totpStep >= totpStep) return false;
      update(userId, { totpStep });
      return true;
    },
    async beginAttempt(userId, now) {
      const { attempts, attemptsSince } = accountOf(userId);
      const recent = attemptsSince > now - attemptWindow;
      if (recent && attempts >= maxAttempts) return false;
      update(userId, recent ? { attempts: attempts + 1 } : { attempts: 1, attemptsSince: now });
      return true;
    },
    async resetAttempts(userId) {
      update(userId, { attempts: 0 });
    },
    async replaceRecoveryCodes(userId, hashes) {
      recoveryCodes.set(userId, new Set(hashes));
    },
    claimRecoveryCode: async (userId, hash) => recoveryCodes.get(userId)?.delete(hash) ?? false,
    countRecoveryCodes: async (userId) => recoveryCodes.get(userId)?.size ?? 0,
    passkeys: async (userId) => [...passkeys.values()].filter((passkey) => passkey.userId === userId),
    async addPasskey(passkey) {
      passkeys.set(passkey.id, passkey);
    },
    async updateCounter(id, counter) {
      const passkey = passkeys.get(id);
      if (passkey) passkeys.set(id, { ...passkey, counter });
    },
    async removePasskey(userId, id) {
      if (passkeys.get(id)?.userId === userId) passkeys.delete(id);
    },
  };
}
