import { addedColumns, collections, columnsOf } from '../schema.js';
import type { GoogleRequest } from './client.js';

const driveFiles = 'https://www.googleapis.com/drive/v3/files';
export const spreadsheets = 'https://sheets.googleapis.com/v4/spreadsheets';
export const deletedColumn = '_deleted';

export const headersOf = (collection: (typeof collections)[number]) => {
  const added = Object.keys(addedColumns[collection] ?? {});
  return [...Object.keys(columnsOf(collection)).filter((name) => !added.includes(name)), deletedColumn, ...added];
};

export const headerUpdate = (title: (typeof collections)[number]) => ({
  updateCells: {
    start: { sheetId: sheetIdOf(title), rowIndex: 0, columnIndex: 0 },
    rows: [{ values: headersOf(title).map((stringValue) => ({ userEnteredValue: { stringValue } })) }],
    fields: 'userEnteredValue',
  },
});

export async function findSpreadsheet(request: GoogleRequest): Promise<string | null> {
  const query = new URLSearchParams({
    q: "appProperties has { key='kiiro' and value='ledger' } and trashed = false",
    fields: 'nextPageToken,files(id)',
    orderBy: 'createdTime',
    pageSize: '1',
  });
  for (;;) {
    const { files, nextPageToken } = await request<{ files: { id: string }[]; nextPageToken?: string }>(
      `${driveFiles}?${query}`,
    );
    if (files.length) return files[0].id;
    if (!nextPageToken) return null;
    query.set('pageToken', nextPageToken);
  }
}

export async function createSpreadsheet(request: GoogleRequest): Promise<string> {
  const created = await request<{ id: string }>(`${driveFiles}?fields=id`, {
    name: 'KIIRO 帳本',
    mimeType: 'application/vnd.google-apps.spreadsheet',
    appProperties: { kiiro: 'ledger' },
  });
  const id = (await findSpreadsheet(request)) ?? created.id;
  await prepareSpreadsheet(request, id);
  return id;
}

export async function prepareSpreadsheet(request: GoogleRequest, id: string): Promise<void> {
  const { sheets } = await request<{ sheets: { properties: { title: string } }[] }>(
    `${spreadsheets}/${id}?fields=sheets.properties(title)`,
  );
  const existing = new Set(sheets.map((sheet) => sheet.properties.title));
  const missing = collections.filter((collection) => !existing.has(collection));
  if (!missing.length) return;
  await request(`${spreadsheets}/${id}:batchUpdate`, {
    requests: missing.flatMap((title) => [
      { addSheet: { properties: { sheetId: sheetIdOf(title), title, gridProperties: { frozenRowCount: 1 } } } },
      headerUpdate(title),
    ]),
  });
}

export const sheetIdOf = (collection: (typeof collections)[number]) => 1000 + collections.indexOf(collection);
