import { createLocalGateway, createUsecases, DomainError, type DomainErrorCode, type Gateway, type NonceGuard, type Store } from '@kiiro/core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { cors } from 'hono/cors';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import { createSessions, sessionLifetime, type VerifyIdentity } from './auth.js';
import { coordinatesSchema, type FindNearbyPlaces } from './nearby-places.js';
import { findProcedure } from './procedures.js';
import { checkSignature, type SignatureResult } from './request-signature.js';

export interface AppOptions {
  store: Store;
  claimNonce: NonceGuard;
  verifyIdentity: VerifyIdentity;
  sessionSecret: string;
  googleClientId: string;
  secureCookies: boolean;
  webOrigins?: string[];
  findNearbyPlaces?: FindNearbyPlaces;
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
const nativeOrigin = 'https://localhost';

const bearerToken = (header: string | undefined) => (header?.startsWith('Bearer ') ? header.slice(7) : undefined);

export const parseOrigins = (list = '') => list.split(',').map((origin) => origin.trim()).filter(Boolean);

const parseJson = (body: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
};

const inviteAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const createInviteCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => inviteAlphabet[byte % 32]).join('');

export function createApp({
  store,
  claimNonce,
  verifyIdentity,
  sessionSecret,
  googleClientId,
  secureCookies,
  findNearbyPlaces,
  webOrigins = [],
}: AppOptions) {
  const usecases = createUsecases({
    store,
    createId: () => crypto.randomUUID(),
    createInviteCode,
    now: () => new Date(),
  });
  const sessions = createSessions(sessionSecret);
  const cookieName = secureCookies ? '__Host-session' : 'session';
  const cookie = { path: '/', httpOnly: true, sameSite: 'Lax', secure: secureCookies } as const;

  async function authenticate(c: Context): Promise<{ userId: string; input: unknown } | Response> {
    const session = await sessions.read(bearerToken(c.req.header('Authorization')) ?? getCookie(c, cookieName));
    if (!session) return c.json({ message: '請先登入' }, 401);

    const body = new Uint8Array(await c.req.arrayBuffer());
    const signature = await checkSignature(c.req.raw, body, session, claimNonce);
    if (signature === 'valid') return { userId: session.userId, input: parseJson(body) };
    const { status, message } = rejections[signature];
    return c.json({ message, ...(signature === 'stale' && { serverTime: Date.now() }) }, status);
  }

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
  app.get('/config', (c) => c.json({ googleClientId, nearbyPlaces: Boolean(findNearbyPlaces) }));

  app.post('/session', async (c) => {
    const body = credentialSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ message: '缺少登入憑證' }, 400);
    const identity = await verifyIdentity(body.data.credential).catch(() => null);
    if (!identity) return c.json({ message: 'Google 登入驗證失敗' }, 401);
    const user = await usecases.users.signIn(identity);
    const { token, signingKey } = await sessions.issue(user.id);
    if (body.data.bearer) return c.json({ user, signingKey, token });
    setCookie(c, cookieName, token, { ...cookie, maxAge: sessionLifetime });
    return c.json({ user, signingKey });
  });

  app.delete('/session', (c) => {
    deleteCookie(c, cookieName, cookie);
    return c.body(null, 204);
  });

  app.post('/places/nearby', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    const position = coordinatesSchema.safeParse(request.input);
    if (!position.success) return c.json({ message: '輸入資料格式不正確' }, 400);
    if (!findNearbyPlaces) return c.json({ names: [] });
    const names = await findNearbyPlaces(position.data).catch(() => null);
    return names ? c.json({ names }) : c.json({ message: '目前無法查詢附近商店' }, 502);
  });

  app.post('/:group/:method', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;

    const { group, method } = c.req.param();
    const schema = findProcedure(group, method);
    if (!schema) return c.json({ message: '找不到此功能' }, 404);
    const args = schema.safeParse(request.input);
    if (!args.success) return c.json({ message: '輸入資料格式不正確' }, 400);

    const methods = createLocalGateway(usecases, request.userId)[group as keyof Gateway] as unknown as Record<
      string,
      (...values: unknown[]) => Promise<unknown>
    >;
    return c.json((await methods[method](...args.data)) ?? null);
  });

  return app;
}
