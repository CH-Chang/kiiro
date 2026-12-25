import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDriveAuthorizer } from '../src/drive-tokens.js';

const secret = 'x'.repeat(32);

function createClient(respond: (parameters: URLSearchParams) => Response) {
  const requests: URLSearchParams[] = [];
  const app = createApp({
    store: createMemoryStore(),
    claimNonce: createMemoryNonceGuard(),
    verifyIdentity: async () => Promise.reject(new Error()),
    sessionSecret: secret,
    googleClientId: 'client',
    secureCookies: true,
    driveAuthorizer: createDriveAuthorizer('client', 'client-secret', secret, async (_, init) => {
      requests.push(init!.body as URLSearchParams);
      return respond(init!.body as URLSearchParams);
    }),
  });
  const headers = { 'Content-Type': 'application/json', Origin: 'https://pages.example' };
  const connect = () => app.request('/api/drive/connect', { method: 'POST', headers, body: '{"code":"code"}' });
  const call = async (path: string, session: { token: string; signingKey: string }) => {
    const request = { method: 'POST', path, date: new Date().toISOString(), nonce: crypto.randomUUID(), body: new TextEncoder().encode('[]') };
    return app.request(path, {
      method: 'POST',
      body: '[]',
      headers: {
        ...headers,
        Authorization: `Bearer ${session.token}`,
        'X-Date': request.date,
        'X-Nonce': request.nonce,
        'X-Signature': await signRequest(await importSigningKey(session.signingKey), request),
      },
    });
  };
  return { requests, connect, call };
}

const issued = { access_token: 'first', expires_in: 3599, refresh_token: 'long-lived' };

it('keeps the refresh token sealed and renews access for signed requests', async () => {
  const { requests, connect, call } = createClient((parameters) =>
    Response.json(parameters.get('grant_type') === 'refresh_token' ? { access_token: 'second', expires_in: 3599 } : issued),
  );
  const response = await connect();
  const text = await response.text();
  expect(text).not.toContain('long-lived');
  const { accessToken, session } = JSON.parse(text);
  expect(accessToken).toBe('first');
  expect(atob(session.token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'))).not.toContain('long-lived');
  expect(requests[0].get('redirect_uri')).toBe('https://pages.example');

  expect(await (await call('/api/drive/token', session)).json()).toEqual({ accessToken: 'second', expiresIn: 3599 });
  expect(requests[1].get('refresh_token')).toBe('long-lived');
  expect((await call('/api/ledgers/list', session)).status).toBe(401);
});

it('asks for a new connection when Google revoked the grant', async () => {
  const { connect, call } = createClient((parameters) =>
    parameters.get('grant_type') === 'refresh_token'
      ? Response.json({ error: 'invalid_grant' }, { status: 400 })
      : Response.json(issued),
  );
  const { session } = await (await connect()).json();
  expect((await call('/api/drive/token', session)).status).toBe(401);
});

it('retries the exchange with the popup redirect and works without a refresh token', async () => {
  const { connect } = createClient((parameters) =>
    parameters.get('redirect_uri') === 'postmessage'
      ? Response.json({ access_token: 'first', expires_in: 3599 })
      : Response.json({ error: 'redirect_uri_mismatch' }, { status: 400 }),
  );
  expect(await (await connect()).json()).toEqual({ accessToken: 'first', expiresIn: 3599, session: null });
});
