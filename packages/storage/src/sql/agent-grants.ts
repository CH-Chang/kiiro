import type { AgentGrant, AgentGrants } from '@kiiro/core';
import { createStatement, type SqlDriver, type SqlValue } from './driver.js';

const columns = '"id", "userId", "name", "createdAt"';

export function createSqlAgentGrants(driver: SqlDriver): AgentGrants {
  const statement = createStatement(driver.dialect);
  const all = async (parts: TemplateStringsArray, ...params: SqlValue[]) => {
    const { sql } = statement(parts, ...params);
    return (await driver.all({ sql: sql.replace('*', columns), params })) as unknown as AgentGrant[];
  };
  return {
    async approve({ id, userId, name, createdAt }, code) {
      await all`INSERT INTO "agentGrants" ("id", "userId", "name", "createdAt", "code") VALUES (${id}, ${userId}, ${name}, ${createdAt}, ${code}) ON CONFLICT DO NOTHING RETURNING *`;
    },
    async claim(code, approvedAfter) {
      const [grant] =
        await all`UPDATE "agentGrants" SET "code" = NULL WHERE "code" = ${code} AND "createdAt" > ${approvedAfter} RETURNING *`;
      return grant ?? null;
    },
    async rotate(id, current, next, at) {
      const [grant] =
        await all`UPDATE "agentGrants" SET "refreshId" = ${next}, "createdAt" = ${at} WHERE "id" = ${id} AND "refreshId" IS NOT DISTINCT FROM ${current} RETURNING *`;
      return grant ?? null;
    },
    async findRotated(id, refreshId, rotatedAfter) {
      const [grant] =
        await all`SELECT * FROM "agentGrants" WHERE "id" = ${id} AND "refreshId" = ${refreshId} AND "createdAt" > ${rotatedAfter}`;
      return grant ?? null;
    },
    isActive: async (id) => (await all`SELECT * FROM "agentGrants" WHERE "id" = ${id}`).length === 1,
    list: (userId) =>
      all`SELECT * FROM "agentGrants" WHERE "userId" = ${userId} AND "code" IS NULL ORDER BY "createdAt" DESC`,
    async revoke(userId, id) {
      await all`DELETE FROM "agentGrants" WHERE "userId" = ${userId} AND "id" = ${id} RETURNING *`;
    },
    async revokeAll(userId) {
      await all`DELETE FROM "agentGrants" WHERE "userId" = ${userId} RETURNING *`;
    },
    async purge(createdBefore) {
      await all`DELETE FROM "agentGrants" WHERE "createdAt" < ${createdBefore} RETURNING *`;
    },
  };
}
