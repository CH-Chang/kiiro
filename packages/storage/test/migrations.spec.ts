import { expect, it } from 'vitest';
import { createSqliteDriver, createSqlStore, migrate, migrations } from '../src/sql/index.js';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

it('treats every card of an older database as owned', async () => {
  const driver = createSqliteDriver(new DatabaseSync(':memory:'));
  const older = [...migrations['0001_init'], ...migrations['0002_agents']];
  await driver.batch(older.map((sql) => ({ sql, params: [] })));
  await driver.batch([{ sql: `INSERT INTO "cards" ("id", "userId", "archived") VALUES ('old', 'alice', 0)`, params: [] }]);
  await migrate(driver);
  await migrate(driver);
  expect(await createSqlStore(driver).cards.get('old')).toMatchObject({ owned: true, postingDays: 0, kind: 'card' });
});
