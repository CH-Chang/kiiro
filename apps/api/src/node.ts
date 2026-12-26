import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createGoogleRequest, createSheetsStore, prepareSpreadsheet } from '@kiiro/storage/google-sheets';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import {
  createPostgresDriver,
  createSqlAccountSecurity,
  createSqlAgentGrants,
  createSqliteDriver,
  createSqlNonceGuard,
  createSqlStore,
  migrate,
} from '@kiiro/storage/sql';
import { Hono } from 'hono';
import { createApp, parseOrigins } from './app.js';
import { createGoogleVerifier } from './auth.js';
import { createDriveAuthorizer } from './drive-tokens.js';
import { createPlacesFinder } from './nearby-places.js';
import { createServiceAccountToken } from './service-account.js';
import { createSiteHeaders } from './site-headers.js';

const {
  DATABASE_URL,
  SQLITE_PATH = 'data/kiiro.db',
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  WEB_ORIGINS,
  PUBLIC_ORIGIN,
  SESSION_SECRET,
  GOOGLE_SERVICE_ACCOUNT,
  SPREADSHEET_ID,
  GOOGLE_PLACES_KEY,
  WEB_ROOT = '../web/dist',
  NODE_ENV,
  PORT = '3001',
} = process.env;

if (!GOOGLE_CLIENT_ID || !SESSION_SECRET) throw new Error('GOOGLE_CLIENT_ID and SESSION_SECRET are required');

async function createDriver() {
  if (DATABASE_URL) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: DATABASE_URL });
    pool.on('error', console.error);
    return createPostgresDriver(pool);
  }
  const { DatabaseSync } = await import('node:sqlite');
  mkdirSync(dirname(SQLITE_PATH), { recursive: true });
  const database = new DatabaseSync(SQLITE_PATH);
  database.exec('PRAGMA journal_mode = WAL');
  return createSqliteDriver(database);
}

async function createPersistence() {
  if (GOOGLE_SERVICE_ACCOUNT && SPREADSHEET_ID) {
    const request = createGoogleRequest(createServiceAccountToken(GOOGLE_SERVICE_ACCOUNT));
    await prepareSpreadsheet(request, SPREADSHEET_ID);
    return {
      store: createSheetsStore(request, SPREADSHEET_ID),
      claimNonce: createMemoryNonceGuard(),
      agentGrants: createMemoryAgentGrants(),
    };
  }
  const driver = await createDriver();
  await migrate(driver);
  return {
    store: createSqlStore(driver),
    claimNonce: createSqlNonceGuard(driver),
    agentGrants: createSqlAgentGrants(driver),
    accountSecurity: createSqlAccountSecurity(driver),
  };
}

const server = new Hono();
server.route(
  '/',
  createApp({
    ...(await createPersistence()),
    verifyIdentity: createGoogleVerifier([GOOGLE_CLIENT_ID]),
    sessionSecret: SESSION_SECRET,
    googleClientId: GOOGLE_CLIENT_ID,
    publicOrigin: PUBLIC_ORIGIN ? new URL(PUBLIC_ORIGIN).origin : undefined,
    readGuide: () => readFile(join(WEB_ROOT, 'ai/guide.md'), 'utf8'),
    secureCookies: NODE_ENV === 'production',
    webOrigins: parseOrigins(WEB_ORIGINS),
    driveAuthorizer: GOOGLE_CLIENT_SECRET
      ? createDriveAuthorizer(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET)
      : undefined,
    findNearbyPlaces: GOOGLE_PLACES_KEY ? createPlacesFinder(GOOGLE_PLACES_KEY) : undefined,
  }),
);
server.use(createSiteHeaders(WEB_ROOT));
server.use(
  serveStatic({
    root: WEB_ROOT,
    onFound: (path, c) => {
      if (path.endsWith('.md')) c.header('Content-Type', 'text/markdown; charset=utf-8');
    },
  }),
);
server.get('*', serveStatic({ root: WEB_ROOT, path: 'index.html' }));

serve({ fetch: server.fetch, port: Number(PORT) }, ({ port }) => console.log(`KIIRO listening on ${port}`));
