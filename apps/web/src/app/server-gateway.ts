import { createGateway, type User } from '@kiiro/core';
import { signRequest } from '@kiiro/core/signing';
import { isStandalone } from '../platform/runtime.js';
import {
  clearSessionCredentials,
  readSessionCredentials,
  saveSessionCredentials,
} from '../platform/session-credentials.js';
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

let clockOffset = 0;

async function request<T>(server: string, path: string, init: RequestInit = {}): Promise<T> {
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

async function signedRequest<T>(path: string, body: string): Promise<T> {
  const server = currentServer();
  const credentials = await readSessionCredentials(server);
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

export async function callServer<T>(path: string, body: string): Promise<T> {
  try {
    return await signedRequest<T>(path, body);
  } catch (error) {
    if (!(error instanceof RequestError) || !error.serverTime) throw error;
    clockOffset = error.serverTime - Date.now();
    return signedRequest<T>(path, body);
  }
}

export const fetchConfig = async () => (await request<{ googleClientId: string } | null>(currentServer(), 'config'))?.googleClientId;

export async function startServerSession(credential: string): Promise<User> {
  const server = currentServer();
  const { user, ...credentials } = await request<{ user: User; signingKey: string; token?: string }>(server, 'session', {
    method: 'POST',
    body: JSON.stringify({ credential, bearer: isStandalone }),
  });
  await saveSessionCredentials({ ...credentials, server });
  return user;
}

export async function endServerSession() {
  if (!isStandalone) await request<null>(currentServer(), 'session', { method: 'DELETE' });
  await clearSessionCredentials();
}

export const serverGateway = createGateway((group, method, args) => callServer(`${group}/${method}`, JSON.stringify(args)));
