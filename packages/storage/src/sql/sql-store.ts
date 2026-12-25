import type { Change, Entities, EntityName, Query, Repository, Store } from '@kiiro/core';
import { columnsOf, type ColumnType } from '../schema.js';
import type { SqlDriver, SqlRow, SqlStatement, SqlValue } from './driver.js';
import { migrations } from './migrations.js';

const quote = (name: string) => `"${name}"`;

const encode = (value: unknown, type: ColumnType): SqlValue => {
  if (value === null || value === undefined) return null;
  if (type === 'json') return JSON.stringify(value);
  if (type === 'boolean') return value ? 1 : 0;
  return value as SqlValue;
};

const decode = (value: unknown, type: ColumnType): unknown => {
  if (value === null) return null;
  if (type === 'json') return JSON.parse(value as string);
  if (type === 'boolean') return Boolean(value);
  return value;
};

function columnType(table: EntityName, field: string): ColumnType {
  const columns = columnsOf(table);
  if (!Object.hasOwn(columns, field)) throw new Error(`Unknown column: ${table}.${field}`);
  return columns[field];
}

class SqlRepository<K extends EntityName> implements Repository<Entities[K]> {
  constructor(
    private readonly driver: SqlDriver,
    private readonly table: K,
  ) {}

  async get(id: string) {
    const sql = `SELECT * FROM ${quote(this.table)} WHERE "id" = ${this.driver.dialect.placeholder(1)}`;
    const [row] = await this.driver.all({ sql, params: [id] });
    return row ? this.toEntity(row) : null;
  }

  async find(query: Query<Entities[K]> = {}) {
    const { dialect } = this.driver;
    const conditions: string[] = [];
    const params: SqlValue[] = [];
    const bind = (value: SqlValue) => dialect.placeholder(params.push(value));

    for (const [field, expected] of Object.entries(query.where ?? {})) {
      if (expected === undefined) continue;
      const type = columnType(this.table, field);
      if (Array.isArray(expected)) {
        if (expected.length === 0) return [];
        params.push(JSON.stringify(expected.map((value) => encode(value, type))));
        conditions.push(dialect.inList(quote(field), params.length, type === 'number' || type === 'boolean' ? 'number' : 'text'));
      } else if (expected === null) {
        conditions.push(`${quote(field)} IS NULL`);
      } else {
        conditions.push(`${quote(field)} = ${bind(encode(expected, type))}`);
      }
    }

    if (query.range) {
      const { field, from, to } = query.range;
      columnType(this.table, field);
      if (from !== undefined) conditions.push(`${quote(field)} >= ${bind(from)}`);
      if (to !== undefined) conditions.push(`${quote(field)} <= ${bind(to)}`);
    }

    let sql = `SELECT * FROM ${quote(this.table)}`;
    if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
    if (query.orderBy) {
      columnType(this.table, query.orderBy.field);
      sql += ` ORDER BY ${quote(query.orderBy.field)} ${query.orderBy.direction === 'asc' ? 'ASC' : 'DESC'}`;
    }
    if (query.limit !== undefined) sql += ` LIMIT ${bind(query.limit)}`;

    const rows = await this.driver.all({ sql, params });
    return rows.map((row) => this.toEntity(row));
  }

  private toEntity(row: SqlRow) {
    return Object.fromEntries(
      Object.entries(columnsOf(this.table)).map(([field, type]) => [field, decode(row[field], type)]),
    ) as unknown as Entities[K];
  }
}

function toStatement(change: Change, driver: SqlDriver): SqlStatement {
  const table = quote(change.collection);
  if (change.type === 'remove') {
    return { sql: `DELETE FROM ${table} WHERE "id" = ${driver.dialect.placeholder(1)}`, params: [change.id] };
  }
  const columns = Object.entries(columnsOf(change.collection));
  const entity = change.entity as unknown as Record<string, unknown>;
  const names = columns.map(([field]) => quote(field));
  const values = columns.map((_, index) => driver.dialect.placeholder(index + 1));
  const updates = names.filter((name) => name !== '"id"').map((name) => `${name} = excluded.${name}`);
  return {
    sql: `INSERT INTO ${table} (${names.join(', ')}) VALUES (${values.join(', ')}) ON CONFLICT ("id") DO UPDATE SET ${updates.join(', ')}`,
    params: columns.map(([field, type]) => encode(entity[field], type)),
  };
}

export const createSqlStore = (driver: SqlDriver): Store => ({
  users: new SqlRepository(driver, 'users'),
  ledgers: new SqlRepository(driver, 'ledgers'),
  memberships: new SqlRepository(driver, 'memberships'),
  cards: new SqlRepository(driver, 'cards'),
  categories: new SqlRepository(driver, 'categories'),
  channels: new SqlRepository(driver, 'channels'),
  transactions: new SqlRepository(driver, 'transactions'),
  postings: new SqlRepository(driver, 'postings'),
  paymentTools: new SqlRepository(driver, 'paymentTools'),
  async commit(changes) {
    if (changes.length) await driver.batch(changes.map((change) => toStatement(change, driver)));
  },
});

export async function migrate(driver: SqlDriver) {
  await driver.batch([{ sql: 'CREATE TABLE IF NOT EXISTS "migrations" ("name" TEXT PRIMARY KEY NOT NULL)', params: [] }]);
  const applied = new Set((await driver.all({ sql: 'SELECT "name" FROM "migrations"', params: [] })).map(({ name }) => name));
  for (const [name, statements] of Object.entries(migrations)) {
    if (applied.has(name)) continue;
    await driver.batch([
      ...statements.map((sql) => ({ sql, params: [] })),
      { sql: `INSERT INTO "migrations" ("name") VALUES (${driver.dialect.placeholder(1)})`, params: [name] },
    ]);
  }
}
