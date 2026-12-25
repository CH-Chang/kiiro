import type { EntityName } from '@kiiro/core';
import { schema, type ColumnType } from '../schema.js';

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

export const migrations: readonly string[] = [
  ...Object.entries(schema).map(([table, columns]) => {
    const definitions = Object.entries(columns).map(
      ([name, type]) => `"${name}" ${sqlTypes[type]}${name === 'id' ? ' PRIMARY KEY NOT NULL' : ''}`,
    );
    return `CREATE TABLE IF NOT EXISTS "${table}" (${definitions.join(', ')})`;
  }),
  'CREATE TABLE IF NOT EXISTS "nonces" ("id" TEXT PRIMARY KEY NOT NULL, "expiresAt" DOUBLE PRECISION NOT NULL)',
  ...indexes.map(({ table, fields, unique }) => {
    const columns = fields.map((field) => `"${field}"`).join(', ');
    return `CREATE ${unique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS "${table}_${fields.join('_')}" ON "${table}" (${columns})`;
  }),
];
