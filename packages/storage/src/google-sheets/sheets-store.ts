import { DomainError, type Change, type EntityName, type Repository, type Store } from '@kiiro/core';
import { createMemoryStore } from '../memory/memory-store.js';
import { addedColumns, collections, columnsOf } from '../schema.js';
import type { GoogleRequest } from './client.js';
import { deletedColumn, headersOf, headerUpdate, sheetIdOf, spreadsheets } from './spreadsheet.js';

type Cell = string | number | boolean;
type Entity = { id: string };

const maxCellLength = 50_000;

const toCell = (value: unknown) => {
  if (value === null || value === undefined) return {};
  if (typeof value === 'number') return { userEnteredValue: { numberValue: value } };
  if (typeof value === 'boolean') return { userEnteredValue: { boolValue: value } };
  const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
  if (stringValue.length > maxCellLength) throw new DomainError('invalid', '資料超過 Google Sheets 單一儲存格上限');
  return { userEnteredValue: { stringValue } };
};

const toRow = (change: Change) => {
  const removed = change.type === 'remove';
  const entity = (removed ? { id: change.id } : change.entity) as Record<string, unknown>;
  return { values: headersOf(change.collection).map((field) => toCell(field === deletedColumn ? removed : entity[field])) };
};

function toChanges(collection: EntityName, [headers = [], ...rows]: Cell[][]): Change[] {
  const positions = new Map(headers.map((header, index) => [String(header), index]));
  const columns = Object.entries(columnsOf(collection));
  const defaults = addedColumns[collection] ?? {};
  const latest = new Map<Cell, Record<string, unknown>>();
  const read = (row: Cell[], field: string) => {
    const value = row[positions.get(field) ?? -1];
    return value === undefined || value === '' ? null : value;
  };
  return rows.flatMap((row): Change[] => {
    const id = read(row, 'id');
    if (id === null) return [];
    if (read(row, deletedColumn) === true) return [{ type: 'remove', collection, id: String(id) }];
    const entity = Object.fromEntries(
      columns.map(([field, type]) => {
        const written = read(row, field);
        const previous = latest.get(id)?.[field];
        const fallback = defaults[field] ?? null;
        if (written === null && fallback !== null && previous !== undefined) return [field, previous];
        const value = written ?? fallback;
        if (type === 'text') return [field, String(value ?? '')];
        if (type === 'nullableText') return [field, value === null ? null : String(value)];
        return [field, type === 'json' && value !== null ? JSON.parse(String(value)) : value];
      }),
    );
    latest.set(id, entity);
    return [{ type: 'save', collection, entity } as unknown as Change];
  });
}

export function createSheetsStore(request: GoogleRequest, spreadsheetId: string, cacheMs = 5_000): Store {
  let snapshot: Promise<Store> | null = null;
  let expiresAt = 0;

  const load = async () => {
    const query = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' });
    for (const collection of collections) query.append('ranges', `'${collection}'`);
    const { valueRanges } = await request<{ valueRanges: { values?: Cell[][] }[] }>(
      `${spreadsheets}/${spreadsheetId}/values:batchGet?${query}`,
    );
    const outdated = collections.filter((name, index) => (valueRanges[index].values?.[0]?.length ?? 0) < headersOf(name).length);
    if (outdated.length) {
      await request(`${spreadsheets}/${spreadsheetId}:batchUpdate`, { requests: outdated.map(headerUpdate) });
    }
    const store = createMemoryStore();
    await store.commit(collections.flatMap((name, index) => toChanges(name, valueRanges[index].values ?? [])));
    return store;
  };

  const current = () => {
    if (!snapshot || Date.now() >= expiresAt) {
      const loading = load();
      snapshot = loading;
      expiresAt = Date.now() + cacheMs;
      loading.catch(() => {
        if (snapshot === loading) snapshot = null;
      });
    }
    return snapshot;
  };

  const repository = (collection: EntityName): Repository<Entity> => ({
    get: async (id) => (await current())[collection].get(id),
    find: async (query) => ((await current())[collection] as unknown as Repository<Entity>).find(query),
  });

  return {
    ...(Object.fromEntries(collections.map((name) => [name, repository(name)])) as unknown as Omit<Store, 'commit'>),
    async commit(changes: readonly Change[]) {
      if (!changes.length) return;
      const rows = new Map<EntityName, ReturnType<typeof toRow>[]>();
      for (const change of changes) {
        const pending = rows.get(change.collection);
        if (pending) pending.push(toRow(change));
        else rows.set(change.collection, [toRow(change)]);
      }
      try {
        await request(`${spreadsheets}/${spreadsheetId}:batchUpdate`, {
          requests: [...rows].map(([collection, values]) => ({
            appendCells: { sheetId: sheetIdOf(collection), rows: values, fields: 'userEnteredValue' },
          })),
        });
      } finally {
        snapshot = null;
      }
    },
  } as Store;
}
