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

  expect(await grants.rotate('grant', null, 'first', 2000)).toEqual({ ...grant, createdAt: 2000 });
  expect(await grants.rotate('grant', null, 'again', 3000)).toBeNull();
  const rotations = await Promise.all([grants.rotate('grant', 'first', 'a', 3000), grants.rotate('grant', 'first', 'b', 3000)]);
  expect(rotations.filter(Boolean)).toHaveLength(1);

  await grants.rotate('grant', 'a', 'latest', 4000);
  await grants.rotate('grant', 'b', 'latest', 4000);
  expect(await grants.findRotated('grant', 'latest', 3999)).toMatchObject({ id: 'grant', userId: 'alice' });
  expect(await grants.findRotated('grant', 'latest', 4000)).toBeNull();
  expect(await grants.findRotated('grant', 'first', 0)).toBeNull();

  await grants.revoke('mallory', 'grant');
  expect(await grants.isActive('grant')).toBe(true);
  await grants.revoke('alice', 'grant');
  expect(await grants.isActive('grant')).toBe(false);

  await grants.approve(grant, 'LATER');
  await grants.purge(1001);
  expect(await grants.isActive('grant')).toBe(false);
});
