import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFakeGoogle } from '../../../packages/storage/test/fake-google.js';
import { createDriveEngine, type Event } from '../src/drive-engine/drive-engine.js';

const about = { user: { displayName: 'Alice', emailAddress: 'alice@example.com', permissionId: 'alice' } };
const received: Event[] = [];
let answerToken: (id: string) => void;
let receive: ReturnType<typeof createDriveEngine>;

const resultOf = (id: string) => received.find((event) => event.type !== 'ready' && event.type !== 'token' && event.id === id);

beforeEach(() => {
  const google = createFakeGoogle();
  received.length = 0;
  vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
    url.includes('/about') ? Promise.resolve(Response.json(about)) : google.fetcher(url, init),
  );
  answerToken = (id) => void receive({ type: 'token', id, token: 'token' });
  receive = createDriveEngine((event) => {
    received.push(event);
    if (event.type === 'token') queueMicrotask(() => answerToken(event.id));
  });
});

afterEach(() => vi.unstubAllGlobals());

it('opens the spreadsheet and answers calls with JSON', async () => {
  await receive({ type: 'open', id: 'open' });
  expect(JSON.parse((resultOf('open') as { body: string }).body)).toMatchObject({ name: 'Alice' });
  await receive({ type: 'call', id: 'list', path: 'ledgers/list', arguments: '[]' });
  expect(JSON.parse((resultOf('list') as { body: string }).body)).toHaveLength(1);
});

it('explains rejected input', async () => {
  await receive({ type: 'call', id: 'missing', path: 'transactions/get', arguments: '["missing"]' });
  expect(resultOf('missing')).toMatchObject({ type: 'failure', status: 404 });
});

it('reports missing consent and recovers once it is granted', async () => {
  const grant = answerToken;
  answerToken = (id) => void receive({ type: 'token', id, status: 401, message: '需要重新連接 Google Drive' });
  await receive({ type: 'call', id: 'denied', path: 'ledgers/list', arguments: '[]' });
  expect(resultOf('denied')).toMatchObject({ type: 'failure', status: 401, message: '需要重新連接 Google Drive' });
  answerToken = grant;
  await receive({ type: 'call', id: 'granted', path: 'ledgers/list', arguments: '[]' });
  expect(resultOf('granted')).toMatchObject({ type: 'result' });
});
