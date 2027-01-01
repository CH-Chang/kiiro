import type { EntityName } from '@kiiro/core';
import { addedColumns, schema, type ColumnType } from '../schema.js';

const sqlTypes: Record<ColumnType, string> = {
  text: 'TEXT',
  nullableText: 'TEXT',
  number: 'DOUBLE PRECISION',
  boolean: 'INTEGER',
  json: 'TEXT',
};

const indexes: { table: EntityName; fields: string[]; unique?: boolean }[] = [
  { table: 'users', fields: ['googleSubject'], unique: true },
  { table: 'users', fields: ['email'], unique: true },
  { table: 'ledgers', fields: ['inviteCode'], unique: true },
  { table: 'memberships', fields: ['userId'] },
  { table: 'memberships', fields: ['ledgerId'] },
  { table: 'cards', fields: ['userId'] },
  { table: 'categories', fields: ['userId'] },
  { table: 'paymentTools', fields: ['userId'] },
  { table: 'channels', fields: ['userId'] },
  { table: 'transactions', fields: ['userId', 'date'] },
  { table: 'transactions', fields: ['cardId', 'date'] },
  { table: 'postings', fields: ['ledgerId', 'date'] },
  { table: 'postings', fields: ['transactionId'] },
];

const initial = [
  ...Object.entries(schema).map(([table, columns]) => {
    const definitions = Object.entries(columns)
      .filter(([name]) => !(name in (addedColumns[table as EntityName] ?? {})))
      .map(([name, type]) => `"${name}" ${sqlTypes[type]}${name === 'id' ? ' PRIMARY KEY NOT NULL' : ''}`);
    return `CREATE TABLE IF NOT EXISTS "${table}" (${definitions.join(', ')})`;
  }),
  'CREATE TABLE IF NOT EXISTS "nonces" ("id" TEXT PRIMARY KEY NOT NULL, "expiresAt" DOUBLE PRECISION NOT NULL)',
  ...indexes.map(({ table, fields, unique }) => {
    const columns = fields.map((field) => `"${field}"`).join(', ');
    return `CREATE ${unique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS "${table}_${fields.join('_')}" ON "${table}" (${columns})`;
  }),
];

export const migrations: Record<string, readonly string[]> = {
  '0001_init': initial,
  '0002_agents': [
    'CREATE TABLE IF NOT EXISTS "agentGrants" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DOUBLE PRECISION NOT NULL, "code" TEXT UNIQUE)',
    'CREATE INDEX IF NOT EXISTS "agentGrants_userId" ON "agentGrants" ("userId")',
  ],
  '0003_owned_cards': ['ALTER TABLE "cards" ADD COLUMN "owned" INTEGER NOT NULL DEFAULT 1'],
  '0004_posting_dates': [
    'ALTER TABLE "cards" ADD COLUMN "postingDays" DOUBLE PRECISION NOT NULL DEFAULT 0',
    'ALTER TABLE "transactions" ADD COLUMN "postedOn" TEXT',
  ],
  '0005_accounts': [`ALTER TABLE "cards" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'card'`],
  '0006_early_closings': [`ALTER TABLE "ledgers" ADD COLUMN "closings" TEXT NOT NULL DEFAULT '[]'`],
  '0007_refresh_tokens': ['ALTER TABLE "agentGrants" ADD COLUMN "refreshId" TEXT'],
  '0008_account_security': [
    'ALTER TABLE "memberships" ADD COLUMN "accepted" INTEGER NOT NULL DEFAULT 1',
    'UPDATE "memberships" SET "accepted" = 0 WHERE "role" <> \'owner\' AND "userId" IN (SELECT "id" FROM "users" WHERE "googleSubject" IS NULL)',
    'CREATE TABLE IF NOT EXISTS "accountSecurity" ("userId" TEXT PRIMARY KEY NOT NULL, "signedOutAt" DOUBLE PRECISION NOT NULL DEFAULT 0, "totpSecret" TEXT, "totpStep" DOUBLE PRECISION NOT NULL DEFAULT 0, "attempts" DOUBLE PRECISION NOT NULL DEFAULT 0, "attemptsSince" DOUBLE PRECISION NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS "recoveryCodes" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL)',
    'CREATE INDEX IF NOT EXISTS "recoveryCodes_userId" ON "recoveryCodes" ("userId")',
    'CREATE TABLE IF NOT EXISTS "passkeys" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL, "rpId" TEXT NOT NULL, "publicKey" TEXT NOT NULL, "counter" DOUBLE PRECISION NOT NULL, "name" TEXT NOT NULL, "createdAt" DOUBLE PRECISION NOT NULL)',
    'CREATE INDEX IF NOT EXISTS "passkeys_userId" ON "passkeys" ("userId")',
  ],
  '0009_ledger_ignore_rewards': [
    'ALTER TABLE "ledgers" ADD COLUMN "ignoreRewards" INTEGER NOT NULL DEFAULT 0',
  ],
  '0010_ledger_ignored_rules': [
    `ALTER TABLE "ledgers" ADD COLUMN "ignoredRules" TEXT NOT NULL DEFAULT '[]'`,
  ],
  '0011_category_parents': [
    'ALTER TABLE "categories" ADD COLUMN "parentId" TEXT',
    'ALTER TABLE "channels" ADD COLUMN "region" TEXT',
  ],
};
