import {
  createLocalGateway,
  createUsecases,
  DomainError,
  type AgentGrants,
  type DomainErrorCode,
  type Gateway,
  type NonceGuard,
  type Store,
} from '@kiiro/core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { cors } from 'hono/cors';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import { createAgentRoutes } from './agents.js';
import { createSessions, driveSessionLifetime, sessionLifetime, type Session, type VerifyIdentity } from './auth.js';
import type { DriveAuthorizer } from './drive-tokens.js';
import { createMcp } from './mcp.js';
import { createOAuth } from './oauth.js';
import { coordinatesSchema, type FindNearbyPlaces } from './nearby-places.js';
import { findProcedure } from './procedures.js';
import { checkSignature, type SignatureResult } from './request-signature.js';

type RateLimiter = (key: string) => Promise<boolean>;

export interface AppOptions {
  store: Store;
  claimNonce: NonceGuard;
  agentGrants: AgentGrants;
  verifyIdentity: VerifyIdentity;
  sessionSecret: string;
  googleClientId: string;
  secureCookies: boolean;
  webOrigins?: string[];
  findNearbyPlaces?: FindNearbyPlaces;
  driveAuthorizer?: DriveAuthorizer;
  allowRequest?: RateLimiter;
  allowPlaces?: RateLimiter;
  publicOrigin?: string;
  readGuide: () => Promise<string>;
}

const statuses: Record<DomainErrorCode, ContentfulStatusCode> = {
  invalid: 400,
  forbidden: 403,
  'not-found': 404,
  conflict: 409,
};

const rejections: Record<Exclude<SignatureResult, 'valid'>, { status: 401 | 403 | 409; message: string }> = {
  invalid: { status: 401, message: '請求簽章無效,請重新登入' },
  stale: { status: 403, message: '裝置時間不正確,請校正後重試' },
  replayed: { status: 409, message: '此請求已處理過' },
};

const credentialSchema = z.object({ credential: z.string().max(8192), bearer: z.boolean().optional() });
const codeSchema = z.object({ code: z.string().max(2048) });
const nativeOrigin = 'https://localhost';

const bearerToken = (header: string | undefined) => (header?.startsWith('Bearer ') ? header.slice(7) : undefined);

export const parseOrigins = (list = '') => list.split(',').map((origin) => origin.trim()).filter(Boolean);

const unlimited: RateLimiter = async () => true;

const rejectBusy = (c: Context) => c.json({ message: '請求太頻繁,請稍後再試' }, 429);

const parseJson = (body: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
};

const inviteAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const createCode = (length: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (byte) => inviteAlphabet[byte % 32]).join('');

export function createApp({
  store,
  claimNonce,
  agentGrants,
  verifyIdentity,
  sessionSecret,
  googleClientId,
  secureCookies,
  findNearbyPlaces,
  driveAuthorizer,
  allowRequest = unlimited,
  allowPlaces = unlimited,
  webOrigins = [],
  publicOrigin,
  readGuide,
}: AppOptions) {
  const usecases = createUsecases({
    store,
    createId: () => crypto.randomUUID(),
    createInviteCode: () => createCode(12),
    now: () => new Date(),
  });
  const sessions = createSessions(sessionSecret);
  const driveSessions = createSessions(sessionSecret, 'kiiro-drive', driveSessionLifetime);
  const cookieName = secureCookies ? '__Host-session' : 'session';
  const cookie = { path: '/', httpOnly: true, sameSite: 'Lax', secure: secureCookies } as const;

  async function authenticate(
    c: Context,
    issuer = sessions,
  ): Promise<{ session: Session; input: unknown } | Response> {
    const token = bearerToken(c.req.header('Authorization')) ?? (issuer === sessions ? getCookie(c, cookieName) : undefined);
    const session = await issuer.read(token);
    if (!session) return c.json({ message: '請先登入' }, 401);
    if (!(await allowRequest(issuer === driveSessions ? session.id : session.subject))) return rejectBusy(c);

    const body = new Uint8Array(await c.req.arrayBuffer());
    const signature = await checkSignature(c.req.raw, body, session, claimNonce);
    if (signature === 'valid') return { session, input: parseJson(body) };
    const { status, message } = rejections[signature];
    return c.json({ message, ...(signature === 'stale' && { serverTime: Date.now() }) }, status);
  }

  async function callProcedure(c: Context, userId: string, input: unknown, hiddenFields?: Set<string>) {
    const { group, method } = c.req.param() as { group: string; method: string };
    const schema = findProcedure(group, method);
    if (!schema) return c.json({ message: '找不到此功能' }, 404);
    const args = schema.safeParse(input);
    if (!args.success) return c.json({ message: '輸入資料格式不正確' }, 400);

    const methods = createLocalGateway(usecases, userId)[group as keyof Gateway] as unknown as Record<
      string,
      (...values: unknown[]) => Promise<unknown>
    >;
    const result = (await methods[method](...args.data)) ?? null;
    if (!hiddenFields) return c.json(result);
    const visible = JSON.stringify(result, (key, value) => (hiddenFields.has(key) ? undefined : value));
    return c.body(visible, 200, { 'Content-Type': 'application/json' });
  }

  async function startSession(c: Context, userId: string, bearer = false, sessionId?: string) {
    const { token, signingKey } = await sessions.issue(userId, sessionId);
    if (bearer) return { signingKey, token };
    setCookie(c, cookieName, token, { ...cookie, maxAge: sessionLifetime });
    return { signingKey };
  }

  const originOf = (c: Context) => publicOrigin ?? new URL(c.req.url).origin;
  const oauth = createOAuth({ grants: agentGrants, secret: sessionSecret, originOf, authenticate });
  const handleMcp = createMcp({ openGateway: (userId) => createLocalGateway(usecases, userId), readGuide });

  const app = new Hono().basePath('/api');

  app.use(secureHeaders());
  app.use(
    cors({
      origin: [nativeOrigin, ...webOrigins],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Date', 'X-Nonce', 'X-Signature'],
      maxAge: 86_400,
    }),
  );
  app.use(bodyLimit({ maxSize: 256 * 1024 }));
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store');
    if (c.req.method === 'POST' && !c.req.header('Content-Type')?.startsWith('application/json')) {
      return c.json({ message: '僅接受 JSON' }, 415);
    }
    await next();
  });

  app.onError((error, c) => {
    if (error instanceof DomainError) return c.json({ message: error.message }, statuses[error.code]);
    if (error instanceof HTTPException) return error.getResponse();
    console.error(error);
    return c.json({ message: '系統發生錯誤,請稍後再試' }, 500);
  });

  app.get('/health', (c) => c.json({ ok: true }));
  app.get('/config', (c) => c.json({ googleClientId, nearbyPlaces: Boolean(findNearbyPlaces), driveSessions: Boolean(driveAuthorizer) }));

  app.post('/session', async (c) => {
    const body = credentialSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ message: '缺少登入憑證' }, 400);
    const identity = await verifyIdentity(body.data.credential).catch(() => null);
    if (!identity) return c.json({ message: 'Google 登入驗證失敗' }, 401);
    const user = await usecases.users.signIn(identity);
    return c.json({ user, ...(await startSession(c, user.id, body.data.bearer)) });
  });

  app.post('/session/renew', async (c) => {
    const bearer = bearerToken(c.req.header('Authorization'));
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    return c.json(await startSession(c, request.session.subject, Boolean(bearer), request.session.id));
  });

  app.delete('/session', (c) => {
    deleteCookie(c, cookieName, cookie);
    return c.body(null, 204);
  });

  app.post('/drive/connect', async (c) => {
    if (!driveAuthorizer) return c.json({ message: '找不到此功能' }, 404);
    const body = codeSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ message: '缺少授權碼' }, 400);
    const tokens = await driveAuthorizer.connect(body.data.code, c.req.header('Origin') ?? new URL(c.req.url).origin);
    if (!tokens) return c.json({ message: 'Google Drive 授權失敗,請重試' }, 401);
    const { sealedRefreshToken, ...access } = tokens;
    return c.json({ ...access, session: sealedRefreshToken ? await driveSessions.issue(sealedRefreshToken) : null });
  });

  app.post('/drive/token', async (c) => {
    if (!driveAuthorizer) return c.json({ message: '找不到此功能' }, 404);
    const request = await authenticate(c, driveSessions);
    if (request instanceof Response) return request;
    const tokens = await driveAuthorizer.refresh(request.session.subject);
    return tokens ? c.json(tokens) : c.json({ message: '需要重新連接 Google Drive' }, 401);
  });

  app.post('/places/nearby', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    const position = coordinatesSchema.safeParse(request.input);
    if (!position.success) return c.json({ message: '輸入資料格式不正確' }, 400);
    if (!findNearbyPlaces) return c.json({ names: [] });
    if (!(await allowPlaces(request.session.subject))) return rejectBusy(c);
    const names = await findNearbyPlaces(position.data).catch(() => null);
    return names ? c.json({ names }) : c.json({ message: '目前無法查詢附近商店' }, 502);
  });

  app.route(
    '/',
    createAgentRoutes({ grants: agentGrants, sessionSecret, createCode: () => createCode(8), authenticate, callProcedure, listCards: usecases.cards.list }),
  );

  app.route('/', oauth.decisions);

  app.post('/:group/:method', async (c) => {
    const request = await authenticate(c);
    return request instanceof Response ? request : callProcedure(c, request.session.subject, request.input);
  });

  const server = new Hono();
  server.route('/', app);
  server.route('/', oauth.routes);
  server.all('/mcp', cors({ origin: '*', exposeHeaders: ['WWW-Authenticate'] }), bodyLimit({ maxSize: 256 * 1024 }), async (c) => {
    const access = await oauth.authorize(c);
    if (access instanceof Response) return access;
    if (!(await allowRequest(access.userId))) return rejectBusy(c);
    return handleMcp(c.req.raw, { ...access, origin: originOf(c) });
  });
  return server;
}
