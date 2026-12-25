import type { Store } from '@kiiro/core';
import { createGoogleRequest, createSheetsStore, createSpreadsheet } from '../src/google-sheets/index.js';
import { createMemoryStore } from '../src/memory/memory-store.js';
import { createSqliteDriver, createSqlStore, migrate } from '../src/sql/index.js';
import { createFakeGoogle } from './fake-google.js';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

export const createSqliteStore = async (): Promise<Store> => {
  const driver = createSqliteDriver(new DatabaseSync(':memory:'));
  await migrate(driver);
  await migrate(driver);
  return createSqlStore(driver);
};

export const createFakeSheetsStore = async () => {
  const google = createFakeGoogle();
  const request = createGoogleRequest(async () => 'token', google.fetcher, async () => {});
  const id = await createSpreadsheet(request);
  return { ...google, open: () => createSheetsStore(request, id) };
};

export const storeFactories: [string, () => Promise<Store>][] = [
  ['memory', async () => createMemoryStore()],
  ['sqlite', createSqliteStore],
  ['google sheets', async () => (await createFakeSheetsStore()).open()],
];
