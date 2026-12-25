export const settle = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export function createDatabase<T extends string>(name: string, tables: readonly T[]) {
  let database: Promise<IDBDatabase> | undefined;

  const open = () => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => tables.forEach((table) => request.result.createObjectStore(table));
    return settle(request);
  };

  return async (table: T, mode: IDBTransactionMode = 'readonly') =>
    (await (database ??= open())).transaction(table, mode).objectStore(table);
}
