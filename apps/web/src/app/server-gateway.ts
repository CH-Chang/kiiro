import { createGateway, type User } from '@kiiro/core';
import type { AuthenticationResponseJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { signRequest } from '@kiiro/core/signing';
import { supportsPasskeys } from '../platform/passkeys.js';
import { isStandalone } from '../platform/runtime.js';
import { sessionCredentials, type CredentialStore, type IssuedCredentials } from '../platform/session-credentials.js';
import { useConnection } from '../stores/connection.js';

export class RequestError extends Error {
  override readonly name = 'RequestError';

  constructor(
    readonly status: number,
    message: string,
    readonly serverTime?: number,
  ) {
    super(message);
  }
}

const currentServer = () => (isStandalone ? useConnection.getState().serverUrl : '');

const serverAddress = () => new URL(currentServer(), location.origin);

export const serverOrigin = () => serverAddress().origin;

export const serverHost = () => serverAddress().hostname;

interface Issuer {
  credentials: CredentialStore;
  server: string;
}

const renewAfter = 24 * 3_600_000;
let clockOffset = 0;

export async function request<T>(server: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${server}/api/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  }).catch(() => {
    throw new RequestError(0, '無法連線,請檢查網路後重試');
  });
  const isJson = response.headers.get('Content-Type')?.includes('application/json');
  const body = isJson ? await response.json() : null;
  if (!response.ok) {
    throw new RequestError(response.status, body?.message ?? '系統發生錯誤,請稍後再試', body?.serverTime);
  }
  return body as T;
}

async function signedRequest<T>(path: string, body: string, issuer: Issuer): Promise<T> {
  const { server } = issuer;
  const credentials = await issuer.credentials.read(server);
  if (!credentials) throw new RequestError(401, '請先登入');
  const { signingKey, token } = credentials;
  const date = new Date(Date.now() + clockOffset).toISOString();
  const nonce = crypto.randomUUID();
  const signature = await signRequest(signingKey, {
    method: 'POST',
    path: new URL(`${server}/api/${path}`, location.origin).pathname,
    date,
    nonce,
    body: new TextEncoder().encode(body),
  });
  return request<T>(server, path, {
    method: 'POST',
    body,
    headers: {
      'X-Date': date,
      'X-Nonce': nonce,
      'X-Signature': signature,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });
}

export async function callServer<T>(
  path: string,
  body: string,
  issuer: Issuer = { credentials: sessionCredentials, server: currentServer() },
): Promise<T> {
  try {
    return await signedRequest<T>(path, body, issuer);
  } catch (error) {
    if (!(error instanceof RequestError) || !error.serverTime) throw error;
    clockOffset = error.serverTime - Date.now();
    return signedRequest<T>(path, body, issuer);
  }
}

interface ServerConfig {
  googleClientId: string;
  driveSessions?: boolean;
  accountSecurity?: boolean;
}

export interface SecondFactor {
  token: string;
  passkey: PublicKeyCredentialRequestOptionsJSON | null;
}

type IssuedSession = Omit<IssuedCredentials, 'server'> & { user: User };

const saveSession = async ({ user, ...credentials }: IssuedSession, server: string) => {
  await sessionCredentials.save({ ...credentials, server });
  return user;
};

export const fetchConfig = (server = currentServer()) => request<ServerConfig | null>(server, 'config');

export async function startServerSession(credential: string): Promise<{ user: User } | { secondFactor: SecondFactor }> {
  const server = currentServer();
  const result = await request<IssuedSession | { secondFactor: SecondFactor }>(server, 'session', {
    method: 'POST',
    body: JSON.stringify({ credential, bearer: isStandalone, secondFactor: true, passkey: supportsPasskeys }),
  });
  return 'secondFactor' in result ? result : { user: await saveSession(result, server) };
}

export async function verifySecondFactor(
  answer: { token: string } & ({ code: string } | { passkey: AuthenticationResponseJSON }),
): Promise<User> {
  const server = currentServer();
  return saveSession(await request<IssuedSession>(server, 'session/verify', { method: 'POST', body: JSON.stringify(answer) }), server);
}

export async function renewServerSession() {
  const server = currentServer();
  const current = await sessionCredentials.read(server);
  if (current && Date.now() - current.issuedAt < renewAfter) return;
  const renewed = await callServer<Omit<IssuedCredentials, 'server'>>('session/renew', '[]');
  await sessionCredentials.save({ ...renewed, server });
}

export async function endServerSession() {
  if (!isStandalone) await request<null>(currentServer(), 'session', { method: 'DELETE' });
  await sessionCredentials.clear();
}

export const serverGateway = createGateway((group, method, args) => callServer(`${group}/${method}`, JSON.stringify(args)));
