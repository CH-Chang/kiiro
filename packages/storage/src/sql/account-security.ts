import { attemptWindow, maxAttempts, type AccountSecurity, type Passkey } from '@kiiro/core';
import { createStatement, type SqlDriver, type SqlValue } from './driver.js';

export function createSqlAccountSecurity(driver: SqlDriver): AccountSecurity {
  const statement = createStatement(driver.dialect);
  const all = (parts: TemplateStringsArray, ...params: SqlValue[]) => driver.all(statement(parts, ...params));
  const succeeds = async (rows: Promise<unknown[]>) => (await rows).length === 1;

  return {
    async signedOutAt(userId) {
      const [row] = await all`SELECT "signedOutAt" FROM "accountSecurity" WHERE "userId" = ${userId}`;
      return Number(row?.signedOutAt ?? 0);
    },
    async signOutEverywhere(userId, at) {
      await driver.batch([
        statement`INSERT INTO "accountSecurity" ("userId", "signedOutAt") VALUES (${userId}, ${at}) ON CONFLICT ("userId") DO UPDATE SET "signedOutAt" = excluded."signedOutAt"`,
      ]);
    },
    async totpSecret(userId) {
      const [row] = await all`SELECT "totpSecret" FROM "accountSecurity" WHERE "userId" = ${userId}`;
      return (row?.totpSecret as string | undefined) ?? null;
    },
    enableTotp: (userId, secret, step) =>
      succeeds(
        all`INSERT INTO "accountSecurity" ("userId", "totpSecret", "totpStep") VALUES (${userId}, ${secret}, ${step}) ON CONFLICT ("userId") DO UPDATE SET "totpSecret" = excluded."totpSecret", "totpStep" = excluded."totpStep" WHERE "accountSecurity"."totpSecret" IS NULL RETURNING "userId"`,
      ),
    async disableTotp(userId) {
      await driver.batch([
        statement`UPDATE "accountSecurity" SET "totpSecret" = NULL WHERE "userId" = ${userId}`,
        statement`DELETE FROM "recoveryCodes" WHERE "userId" = ${userId}`,
        statement`DELETE FROM "passkeys" WHERE "userId" = ${userId}`,
      ]);
    },
    claimTotpStep: (userId, step) =>
      succeeds(
        all`UPDATE "accountSecurity" SET "totpStep" = ${step} WHERE "userId" = ${userId} AND "totpStep" < ${step} RETURNING "userId"`,
      ),
    beginAttempt(userId, now) {
      const since = now - attemptWindow;
      return succeeds(
        all`UPDATE "accountSecurity" SET "attempts" = CASE WHEN "attemptsSince" > ${since} THEN "attempts" + 1 ELSE 1 END, "attemptsSince" = CASE WHEN "attemptsSince" > ${since} THEN "attemptsSince" ELSE ${now} END WHERE "userId" = ${userId} AND ("attempts" < ${maxAttempts} OR "attemptsSince" <= ${since}) RETURNING "userId"`,
      );
    },
    async resetAttempts(userId) {
      await driver.batch([statement`UPDATE "accountSecurity" SET "attempts" = 0 WHERE "userId" = ${userId}`]);
    },
    async replaceRecoveryCodes(userId, hashes) {
      await driver.batch([
        statement`DELETE FROM "recoveryCodes" WHERE "userId" = ${userId}`,
        ...hashes.map((hash) => statement`INSERT INTO "recoveryCodes" ("id", "userId") VALUES (${hash}, ${userId})`),
      ]);
    },
    claimRecoveryCode: (userId, hash) =>
      succeeds(all`DELETE FROM "recoveryCodes" WHERE "id" = ${hash} AND "userId" = ${userId} RETURNING "id"`),
    countRecoveryCodes: async (userId) => (await all`SELECT "id" FROM "recoveryCodes" WHERE "userId" = ${userId}`).length,
    passkeys: async (userId) =>
      (await all`SELECT "id", "userId", "rpId", "publicKey", "counter", "name", "createdAt" FROM "passkeys" WHERE "userId" = ${userId} ORDER BY "createdAt"`) as unknown as Passkey[],
    async addPasskey({ id, userId, rpId, publicKey, counter, name, createdAt }) {
      await driver.batch([
        statement`INSERT INTO "passkeys" ("id", "userId", "rpId", "publicKey", "counter", "name", "createdAt") VALUES (${id}, ${userId}, ${rpId}, ${publicKey}, ${counter}, ${name}, ${createdAt})`,
      ]);
    },
    async updateCounter(id, counter) {
      await driver.batch([statement`UPDATE "passkeys" SET "counter" = ${counter} WHERE "id" = ${id}`]);
    },
    async removePasskey(userId, id) {
      await driver.batch([statement`DELETE FROM "passkeys" WHERE "id" = ${id} AND "userId" = ${userId}`]);
    },
  };
}
