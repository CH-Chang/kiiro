import { sqliteDialect, type SqlDriver, type SqlRow } from './driver.js';

export interface SqliteClient {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: (string | number | null)[]): unknown[];
    run(...params: (string | number | null)[]): unknown;
  };
}

export const createSqliteDriver = (database: SqliteClient): SqlDriver => ({
  dialect: sqliteDialect,
  all: async ({ sql, params }) => database.prepare(sql).all(...params) as SqlRow[],
  batch: async (statements) => {
    database.exec('BEGIN IMMEDIATE');
    try {
      for (const { sql, params } of statements) database.prepare(sql).run(...params);
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  },
});
