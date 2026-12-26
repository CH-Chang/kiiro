export interface Passkey {
  id: string;
  userId: string;
  rpId: string;
  publicKey: string;
  counter: number;
  name: string;
  createdAt: number;
}

export interface AccountSecurity {
  signedOutAt(userId: string): Promise<number>;
  signOutEverywhere(userId: string, at: number): Promise<void>;
  totpSecret(userId: string): Promise<string | null>;
  enableTotp(userId: string, secret: string, step: number): Promise<boolean>;
  disableTotp(userId: string): Promise<void>;
  claimTotpStep(userId: string, step: number): Promise<boolean>;
  beginAttempt(userId: string, now: number): Promise<boolean>;
  resetAttempts(userId: string): Promise<void>;
  replaceRecoveryCodes(userId: string, hashes: readonly string[]): Promise<void>;
  claimRecoveryCode(userId: string, hash: string): Promise<boolean>;
  countRecoveryCodes(userId: string): Promise<number>;
  passkeys(userId: string): Promise<Passkey[]>;
  addPasskey(passkey: Passkey): Promise<void>;
  updateCounter(id: string, counter: number): Promise<void>;
  removePasskey(userId: string, id: string): Promise<void>;
}

export const maxAttempts = 5;
export const attemptWindow = 15 * 60_000;
