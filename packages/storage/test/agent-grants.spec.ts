import { expect, it } from 'vitest';
import { createMemoryAgentGrants } from '../src/memory/agent-grants.js';
import { createSqlAgentGrants, createSqliteDriver, migrate } from '../src/sql/index.js';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

it.each([
  ['memory', async () => createMemoryAgentGrants()],
  [
    'sqlite',
    async () => {
      const driver = createSqliteDriver(new DatabaseSync(':memory:'));
      await migrate(driver);
      return createSqlAgentGrants(driver);
    },
  ],
])('%s hands an approved grant out once and forgets it when revoked', async (_, create) => {
  const grants = await create();
  const grant = { id: 'grant', userId: 'alice', name: 'Claude', createdAt: 1000 };
  expect(await grants.claim('CODE', 0)).toBeNull();
  await grants.approve(grant, 'CODE');
  await grants.approve({ ...grant, id: 'other', userId: 'mallory' }, 'CODE');
  expect(await grants.list('alice')).toEqual([]);
  expect(await grants.claim('CODE', 1000)).toBeNull();

  const claims = await Promise.all([grants.claim('CODE', 999), grants.claim('CODE', 999)]);
  expect(claims.filter(Boolean)).toEqual([grant]);
  expect(await grants.list('alice')).toEqual([grant]);

  await grants.revoke('mallory', 'grant');
  expect(await grants.isActive('grant')).toBe(true);
  await grants.revoke('alice', 'grant');
  expect(await grants.isActive('grant')).toBe(false);

  await grants.approve(grant, 'LATER');
  await grants.purge(1001);
  expect(await grants.isActive('grant')).toBe(false);
});
