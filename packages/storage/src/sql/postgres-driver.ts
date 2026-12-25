import { postgresDialect, type SqlDriver, type SqlRow } from './driver.js';

interface PostgresConnection {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  release(): void;
}

export interface PostgresPool {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  connect(): Promise<PostgresConnection>;
}

export const createPostgresDriver = (pool: PostgresPool): SqlDriver => ({
  dialect: postgresDialect,
  all: async ({ sql, params }) => (await pool.query(sql, params)).rows as SqlRow[],
  batch: async (statements) => {
    const connection = await pool.connect();
    try {
      await connection.query('BEGIN');
      for (const { sql, params } of statements) await connection.query(sql, params);
      await connection.query('COMMIT');
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    } finally {
      connection.release();
    }
  },
});
