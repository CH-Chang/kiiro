import type { Query } from '@kiiro/core';

export function runQuery<T extends object>(rows: Iterable<T>, query: Query<T> = {}): T[] {
  const { where = {}, range, orderBy, limit } = query;
  const conditions = Object.entries(where).filter(([, expected]) => expected !== undefined);
  const read = (row: T, field: string) => (row as Record<string, unknown>)[field];

  const result = [...rows].filter(
    (row) =>
      conditions.every(([field, expected]) =>
        Array.isArray(expected) ? expected.includes(read(row, field)) : read(row, field) === expected,
      ) &&
      (range?.from === undefined || String(read(row, range.field)) >= range.from) &&
      (range?.to === undefined || String(read(row, range.field)) <= range.to),
  );

  if (orderBy) {
    const sign = orderBy.direction === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      const left = read(a, orderBy.field) as string | number;
      const right = read(b, orderBy.field) as string | number;
      return left === right ? 0 : left < right ? -sign : sign;
    });
  }
  return limit === undefined ? result : result.slice(0, limit);
}
