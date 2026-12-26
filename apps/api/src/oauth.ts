import type { AgentGrants } from '@kiiro/core';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { jwtVerify, SignJWT, type JWTPayload } from 'jose';
import { z } from 'zod';
import { sessionLifetime, type Session } from './auth.js';

const requestLifetime = 600;
const codeLifetime = 120;
const accessLifetime = 3600;
const retryWindow = 60;

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const appSchemes = new Set(['cursor:', 'vscode:', 'vscode-insiders:']);

const audiences = { client: 'kiiro-oauth-client', request: 'kiiro-oauth-request', code: 'kiiro-oauth-code', refresh: 'kiiro-oauth-refresh' };

const isLoopback = ({ protocol, hostname }: URL) => protocol === 'http:' && loopbackHosts.has(hostname);

function isRedirectAllowed(uri: string) {
  if (!URL.canParse(uri)) return false;
  const url = new URL(uri);
  return !url.hash && !url.username && !url.password && (url.protocol === 'https:' || isLoopback(url) || appSchemes.has(url.protocol));
}

function matchesRedirect(registered: string, requested: string) {
  if (registered === requested) return true;
  if (!isRedirectAllowed(requested)) return false;
  const [known, given] = [new URL(registered), new URL(requested)];
  if (!isLoopback(known) || !isLoopback(given)) return false;
  known.port = given.port;
  return known.href === given.href;
}

const encodeBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

const hash = async (value: string) => encodeBase64Url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));

const registrationSchema = z.object({
  redirect_uris: z.array(z.string().max(500).refine(isRedirectAllowed)).min(1).max(10),
  client_name: z.string().trim().min(1).max(50).catch('AI 助理'),
});

const clientSchema = z.object({ name: z.string(), redirectUris: z.array(z.string()) });

const requestSchema = z.object({
  clientHash: z.string(),
  clientName: z.string(),
  redirectUri: z.string(),
  challenge: z.string(),
  state: z.string().optional(),
});
type AuthorizationRequest = z.infer<typeof requestSchema>;

const codeSchema = z.object({
  sub: z.string(),
  jti: z.string(),
  code: z.string(),
  clientHash: z.string(),
  redirectUri: z.string(),
  challenge: z.string(),
});

const refreshSchema = z.object({ sub: z.string(), jti: z.string(), refreshId: z.string(), clientHash: z.string() });

const exchangeSchema = z.object({
  code: z.string(),
  client_id: z.string(),
  redirect_uri: z.string().optional(),
  code_verifier: z.string().regex(/^[A-Za-z0-9\-._~]{43,128}$/),
});
const renewalSchema = z.object({ refresh_token: z.string(), client_id: z.string() });
const decisionSchema = z.object({ request: z.string().max(8192), approved: z.boolean() });
const inspectionSchema = z.object({ request: z.string().max(8192) });

interface OAuthOptions {
  grants: AgentGrants;
  secret: string;
  originOf: (c: Context) => string;
  authenticate: (c: Context) => Promise<{ session: Session; input: unknown } | Response>;
}

export function createOAuth({ grants, secret, originOf, authenticate }: OAuthOptions) {
  const key = new TextEncoder().encode(secret);

  const sign = (audience: string, claims: JWTPayload, lifetime?: number) => {
    const token = new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuer('kiiro').setAudience(audience).setIssuedAt();
    return (lifetime ? token.setExpirationTime(`${lifetime}s`) : token).sign(key);
  };
  const open = async <T,>(audience: string, token: string | undefined, schema: z.ZodType<T>): Promise<T | null> => {
    try {
      const { payload } = await jwtVerify(token ?? '', key, { issuer: 'kiiro', audience, algorithms: ['HS256'] });
      return schema.safeParse(payload).data ?? null;
    } catch {
      return null;
    }
  };

  const resourceOf = (c: Context) => `${originOf(c)}/mcp`;
  const isForUs = (c: Context, resource: string | undefined) => !resource || [resourceOf(c), originOf(c), `${originOf(c)}/`].includes(resource);

  const redirectBack = (c: Context, { redirectUri, state }: Pick<AuthorizationRequest, 'redirectUri' | 'state'>, result: Record<string, string>) => {
    const url = new URL(redirectUri);
    for (const [name, value] of Object.entries({ ...result, ...(state && { state }), iss: originOf(c) })) url.searchParams.set(name, value);
    return url.href;
  };

  async function issueTokens(c: Context, grant: { id: string; userId: string }, clientHash: string, refreshId: string) {
    const claims = { sub: grant.userId, jti: grant.id };
    return c.json({
      access_token: await sign(resourceOf(c), claims, accessLifetime),
      token_type: 'Bearer',
      expires_in: accessLifetime,
      refresh_token: await sign(audiences.refresh, { ...claims, refreshId, clientHash }, sessionLifetime),
    });
  }

  const fail = (c: Context, error: string, status: 400 | 401 = 400) => c.json({ error }, status);

  async function exchangeCode(c: Context, form: unknown) {
    const { data } = exchangeSchema.safeParse(form);
    if (!data) return fail(c, 'invalid_request');
    const issued = await open(audiences.code, data.code, codeSchema);
    if (
      !issued ||
      issued.clientHash !== (await hash(data.client_id)) ||
      (data.redirect_uri ?? issued.redirectUri) !== issued.redirectUri ||
      issued.challenge !== (await hash(data.code_verifier))
    ) {
      return fail(c, 'invalid_grant');
    }
    const grant = await grants.claim(issued.code, Date.now() - codeLifetime * 1000);
    const refreshId = crypto.randomUUID();
    if (!grant || !(await grants.rotate(grant.id, null, refreshId, Date.now()))) {
      await grants.revoke(issued.sub, issued.jti);
      return fail(c, 'invalid_grant');
    }
    return issueTokens(c, grant, issued.clientHash, refreshId);
  }

  async function renew(c: Context, form: unknown) {
    const { data } = renewalSchema.safeParse(form);
    if (!data) return fail(c, 'invalid_request');
    const issued = await open(audiences.refresh, data.refresh_token, refreshSchema);
    if (!issued || issued.clientHash !== (await hash(data.client_id))) return fail(c, 'invalid_grant');
    const now = Date.now();
    const refreshId = await hash(issued.refreshId);
    const grant =
      (await grants.rotate(issued.jti, issued.refreshId, refreshId, now)) ??
      (await grants.findRotated(issued.jti, refreshId, now - retryWindow * 1000));
    if (grant) return issueTokens(c, grant, issued.clientHash, refreshId);
    await grants.revoke(issued.sub, issued.jti);
    return fail(c, 'invalid_grant');
  }

  const routes = new Hono();
  routes.use('/.well-known/*', cors());
  routes.use('/oauth/*', cors(), bodyLimit({ maxSize: 32 * 1024 }), async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  });

  routes.on('GET', ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp'], (c) =>
    c.json({
      resource: resourceOf(c),
      resource_name: 'KIIRO',
      authorization_servers: [originOf(c)],
      bearer_methods_supported: ['header'],
    }),
  );

  routes.get('/.well-known/oauth-authorization-server', (c) => {
    const origin = originOf(c);
    return c.json({
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/oauth/register`,
      response_types_supported: ['code'],
      response_modes_supported: ['query'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
      code_challenge_methods_supported: ['S256'],
      authorization_response_iss_parameter_supported: true,
    });
  });

  routes.get('/.well-known/openid-configuration', (c) => c.notFound());

  routes.post('/oauth/register', async (c) => {
    const { data } = registrationSchema.safeParse(await c.req.json().catch(() => null));
    if (!data) return fail(c, 'invalid_redirect_uri');
    const { client_name: name, redirect_uris: redirectUris } = data;
    return c.json(
      {
        client_id: await sign(audiences.client, { name, redirectUris }),
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: name,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
      },
      201,
    );
  });

  routes.get('/oauth/authorize', async (c) => {
    const query = c.req.query();
    const client = await open(audiences.client, query.client_id, clientSchema);
    const redirectUri = query.redirect_uri ?? (client?.redirectUris.length === 1 ? client.redirectUris[0] : '');
    const { state, code_challenge: challenge = '' } = query;
    if (
      !client?.redirectUris.some((registered) => matchesRedirect(registered, redirectUri)) ||
      query.response_type !== 'code' ||
      query.code_challenge_method !== 'S256' ||
      !/^[\w-]{43}$/.test(challenge) ||
      !isForUs(c, query.resource)
    ) {
      return c.text('連線請求不正確,請從 AI 重新連線', 400);
    }
    const request = { clientHash: await hash(query.client_id!), clientName: client.name, redirectUri, challenge, state };
    return c.redirect(`/authorize?request=${await sign(audiences.request, request, requestLifetime)}`);
  });

  routes.post('/oauth/token', async (c) => {
    const form = await c.req.parseBody();
    if (!isForUs(c, typeof form.resource === 'string' ? form.resource : undefined)) return fail(c, 'invalid_target');
    const clientId = typeof form.client_id === 'string' ? form.client_id : undefined;
    if (!(await open(audiences.client, clientId, clientSchema))) return fail(c, 'invalid_client', 401);
    if (form.grant_type === 'authorization_code') return exchangeCode(c, form);
    if (form.grant_type === 'refresh_token') return renew(c, form);
    return fail(c, 'unsupported_grant_type');
  });

  const decisions = new Hono();
  const expired = '連線請求已過期,請從 AI 重新連線';

  decisions.post('/oauth/inspect', async (c) => {
    const call = await authenticate(c);
    if (call instanceof Response) return call;
    const request = await open(audiences.request, inspectionSchema.safeParse(call.input).data?.request, requestSchema);
    if (!request) return c.json({ message: expired }, 400);
    const { protocol, host } = new URL(request.redirectUri);
    return c.json({ name: request.clientName, destination: appSchemes.has(protocol) ? protocol.slice(0, -1) : host });
  });

  decisions.post('/oauth/decide', async (c) => {
    const call = await authenticate(c);
    if (call instanceof Response) return call;
    const { data: decision } = decisionSchema.safeParse(call.input);
    const request = await open(audiences.request, decision?.request, requestSchema);
    if (!decision || !request) return c.json({ message: expired }, 400);
    if (!decision.approved) return c.json({ redirectTo: redirectBack(c, request, { error: 'access_denied' }) });

    const { clientHash, clientName: name, redirectUri, challenge } = request;
    const { subject: userId } = call.session;
    const now = Date.now();
    const id = crypto.randomUUID();
    const code = crypto.randomUUID();
    await grants.purge(now - sessionLifetime * 1000);
    await grants.approve({ id, userId, name, createdAt: now }, code);
    const issued = await sign(audiences.code, { sub: userId, jti: id, code, clientHash, redirectUri, challenge }, codeLifetime);
    return c.json({ redirectTo: redirectBack(c, request, { code: issued }) });
  });

  async function authorize(c: Context) {
    const [scheme, token] = (c.req.header('Authorization') ?? '').split(' ');
    const access = scheme.toLowerCase() === 'bearer' ? await open(resourceOf(c), token, z.object({ sub: z.string(), jti: z.string() })) : null;
    if (access && (await grants.isActive(access.jti))) return { userId: access.sub, token };
    const metadata = `resource_metadata="${originOf(c)}/.well-known/oauth-protected-resource/mcp"`;
    c.header('WWW-Authenticate', `Bearer ${token ? 'error="invalid_token", ' : ''}${metadata}`);
    return fail(c, token ? 'invalid_token' : 'unauthorized', 401);
  }

  return { routes, decisions, authorize };
}
