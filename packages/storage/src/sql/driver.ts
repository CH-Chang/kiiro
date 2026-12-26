export type SqlValue = string | number | null;
export type SqlRow = Record<string, unknown>;

export interface SqlStatement {
  sql: string;
  params: SqlValue[];
}

export interface SqlDialect {
  placeholder(position: number): string;
  inList(column: string, position: number, type: 'text' | 'number'): string;
}

export interface SqlDriver {
  dialect: SqlDialect;
  all(statement: SqlStatement): Promise<SqlRow[]>;
  batch(statements: readonly SqlStatement[]): Promise<void>;
}

export const createStatement =
  ({ placeholder }: SqlDialect) =>
  (parts: TemplateStringsArray, ...params: SqlValue[]): SqlStatement => ({
    sql: parts.reduce((text, part, index) => `${text}${placeholder(index)}${part}`),
    params,
  });

export const sqliteDialect: SqlDialect = {
  placeholder: () => '?',
  inList: (column) => `${column} IN (SELECT value FROM json_each(?))`,
};

export const postgresDialect: SqlDialect = {
  placeholder: (position) => `$${position}`,
  inList: (column, position, type) =>
    `${column} IN (SELECT value::${type === 'text' ? 'text' : 'double precision'} FROM json_array_elements_text($${position}::json))`,
};
