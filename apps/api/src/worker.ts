import type { AccountSecurity, AgentGrants, NonceGuard, Store } from '@kiiro/core';
import { createGoogleRequest, createSheetsStore, prepareSpreadsheet } from '@kiiro/storage/google-sheets';
import { createD1Driver, createSqlAccountSecurity, createSqlAgentGrants, createSqlNonceGuard, createSqlStore, type D1Client } from '@kiiro/storage/sql';
import { createApp, parseOrigins } from './app.js';
import { createGoogleVerifier } from './auth.js';
import { createDriveAuthorizer } from './drive-tokens.js';
import { createPlacesFinder } from './nearby-places.js';
import { createServiceAccountToken } from './service-account.js';

interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  DB: D1Client;
  ASSETS: { fetch(url: URL): Promise<Response> };
  REQUEST_LIMIT: RateLimit;
  PLACES_LIMIT: RateLimit;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET?: string;
  WEB_ORIGINS?: string;
  SESSION_SECRET: string;
  GOOGLE_SERVICE_ACCOUNT?: string;
  SPREADSHEET_ID?: string;
  GOOGLE_PLACES_KEY?: string;
}

type StoreFactory = () => Promise<Store>;

function createStoreFactory(env: Env): StoreFactory {
  if (!env.GOOGLE_SERVICE_ACCOUNT || !env.SPREADSHEET_ID) {
    const store = createSqlStore(createD1Driver(env.DB));
    return async () => store;
  }
  const { SPREADSHEET_ID: id } = env;
  const request = createGoogleRequest(createServiceAccountToken(env.GOOGLE_SERVICE_ACCOUNT));
  let prepared = false;
  return async () => {
    if (!prepared) await prepareSpreadsheet(request, id);
    prepared = true;
    return createSheetsStore(request, id);
  };
}

const allow = (limiter: RateLimit) => async (key: string) => (await limiter.limit({ key })).success;

let openStore: StoreFactory | undefined;
let claimNonce: NonceGuard | undefined;
let agentGrants: AgentGrants | undefined;
let accountSecurity: AccountSecurity | undefined;
let verifyIdentity: ReturnType<typeof createGoogleVerifier> | undefined;

export default {
  async fetch(request: Request, env: Env) {
    openStore ??= createStoreFactory(env);
    claimNonce ??= createSqlNonceGuard(createD1Driver(env.DB));
    agentGrants ??= createSqlAgentGrants(createD1Driver(env.DB));
    accountSecurity ??= createSqlAccountSecurity(createD1Driver(env.DB));
    verifyIdentity ??= createGoogleVerifier([env.GOOGLE_CLIENT_ID]);
    const app = createApp({
      store: await openStore(),
      claimNonce,
      agentGrants,
      accountSecurity,
      allowRequest: allow(env.REQUEST_LIMIT),
      allowPlaces: allow(env.PLACES_LIMIT),
      readGuide: async () => (await env.ASSETS.fetch(new URL('/ai/guide.md', request.url))).text(),
      verifyIdentity,
      sessionSecret: env.SESSION_SECRET ?? '',
      googleClientId: env.GOOGLE_CLIENT_ID,
      secureCookies: true,
      webOrigins: parseOrigins(env.WEB_ORIGINS),
      driveAuthorizer: env.GOOGLE_CLIENT_SECRET
        ? createDriveAuthorizer(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.SESSION_SECRET)
        : undefined,
      findNearbyPlaces: env.GOOGLE_PLACES_KEY ? createPlacesFinder(env.GOOGLE_PLACES_KEY) : undefined,
    });
    return app.fetch(request);
  },
};
