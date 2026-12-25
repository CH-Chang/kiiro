import { collections, columnsOf } from '../schema.js';
import type { GoogleRequest } from './client.js';

const driveFiles = 'https://www.googleapis.com/drive/v3/files';
export const spreadsheets = 'https://sheets.googleapis.com/v4/spreadsheets';
export const deletedColumn = '_deleted';

export const headersOf = (collection: (typeof collections)[number]) => [
  ...Object.keys(columnsOf(collection)),
  deletedColumn,
];

export async function findSpreadsheet(request: GoogleRequest): Promise<string | null> {
  const query = new URLSearchParams({
    q: "appProperties has { key='kiiro' and value='ledger' } and trashed = false",
    fields: 'files(id)',
    orderBy: 'createdTime',
    pageSize: '1',
  });
  const { files } = await request<{ files: { id: string }[] }>(`${driveFiles}?${query}`);
  return files[0]?.id ?? null;
}

export async function createSpreadsheet(request: GoogleRequest): Promise<string> {
  const { id } = await request<{ id: string }>(`${driveFiles}?fields=id`, {
    name: 'KIIRO 帳本',
    mimeType: 'application/vnd.google-apps.spreadsheet',
    appProperties: { kiiro: 'ledger' },
  });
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
    requests: missing.flatMap((title) => {
      const sheetId = sheetIdOf(title);
      const values = headersOf(title).map((stringValue) => ({ userEnteredValue: { stringValue } }));
      return [
        { addSheet: { properties: { sheetId, title, gridProperties: { frozenRowCount: 1 } } } },
        { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 }, rows: [{ values }], fields: 'userEnteredValue' } },
      ];
    }),
  });
}

export const sheetIdOf = (collection: (typeof collections)[number]) => 1000 + collections.indexOf(collection);
