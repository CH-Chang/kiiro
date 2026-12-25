import type { NonceGuard } from '@kiiro/core';
import type { SqlDriver } from './driver.js';

const purgeInterval = 60_000;

export function createSqlNonceGuard(driver: SqlDriver): NonceGuard {
  const { placeholder } = driver.dialect;
  const claim = `INSERT INTO "nonces" ("id", "expiresAt") VALUES (${placeholder(1)}, ${placeholder(2)}) ON CONFLICT DO NOTHING RETURNING "id"`;
  const purge = `DELETE FROM "nonces" WHERE "expiresAt" < ${placeholder(1)}`;
  let nextPurge = 0;

  return async (nonce, expiresAt) => {
    const now = Date.now();
    if (now >= nextPurge) {
      nextPurge = now + purgeInterval;
      await driver.batch([{ sql: purge, params: [now] }]);
    }
    return (await driver.all({ sql: claim, params: [nonce, expiresAt] })).length === 1;
  };
}
