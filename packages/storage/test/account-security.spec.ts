import { attemptWindow } from '@kiiro/core';
import { expect, it } from 'vitest';
import { createMemoryAccountSecurity } from '../src/memory/account-security.js';
import { createSqlAccountSecurity, createSqliteDriver, migrate } from '../src/sql/index.js';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

it.each([
  ['memory', async () => createMemoryAccountSecurity()],
  [
    'sqlite',
    async () => {
      const driver = createSqliteDriver(new DatabaseSync(':memory:'));
      await migrate(driver);
      return createSqlAccountSecurity(driver);
    },
  ],
])('%s keeps account security', async (_, create) => {
  const security = await create();
  expect(await security.signedOutAt('alice')).toBe(0);
  await security.signOutEverywhere('alice', 100);
  await security.signOutEverywhere('alice', 200);
  expect(await security.signedOutAt('alice')).toBe(200);

  expect(await security.totpSecret('alice')).toBeNull();
  expect(await security.enableTotp('alice', 'secret', 10)).toBe(true);
  expect(await security.enableTotp('alice', 'other', 11)).toBe(false);
  expect(await security.totpSecret('alice')).toBe('secret');
  expect(await security.claimTotpStep('alice', 10)).toBe(false);
  const claims = await Promise.all([security.claimTotpStep('alice', 11), security.claimTotpStep('alice', 11)]);
  expect(claims.filter(Boolean)).toHaveLength(1);

  const start = attemptWindow * 2;
  const attempts = await Promise.all(Array.from({ length: 7 }, () => security.beginAttempt('alice', start)));
  expect(attempts.filter(Boolean)).toHaveLength(5);
  expect(await security.beginAttempt('alice', start + attemptWindow)).toBe(true);
  await security.resetAttempts('alice');

  await security.replaceRecoveryCodes('alice', ['old']);
  await security.replaceRecoveryCodes('alice', ['a', 'b']);
  expect(await security.claimRecoveryCode('alice', 'old')).toBe(false);
  expect(await security.claimRecoveryCode('mallory', 'a')).toBe(false);
  expect(await security.claimRecoveryCode('alice', 'a')).toBe(true);
  expect(await security.claimRecoveryCode('alice', 'a')).toBe(false);
  expect(await security.countRecoveryCodes('alice')).toBe(1);

  const passkey = { id: 'key', userId: 'alice', rpId: 'example.com', publicKey: 'public', counter: 0, name: '筆電', createdAt: 1 };
  await security.addPasskey(passkey);
  await security.updateCounter('key', 3);
  await security.removePasskey('mallory', 'key');
  expect(await security.passkeys('alice')).toEqual([{ ...passkey, counter: 3 }]);

  await security.disableTotp('alice');
  expect(await security.totpSecret('alice')).toBeNull();
  expect(await security.countRecoveryCodes('alice')).toBe(0);
  expect(await security.passkeys('alice')).toEqual([]);
  expect(await security.signedOutAt('alice')).toBe(200);
});
