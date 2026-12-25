import { signText, importSigningKey } from '@kiiro/core/signing';
import { z } from 'zod';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const tokensSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
});
const errorSchema = z.object({ error: z.string() });

export interface DriveTokens {
  accessToken: string;
  expiresIn: number;
  sealedRefreshToken?: string;
}

export interface DriveAuthorizer {
  connect(code: string, origin: string): Promise<DriveTokens | null>;
  refresh(sealedRefreshToken: string): Promise<DriveTokens | null>;
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (character) => character.charCodeAt(0));

export function createDriveAuthorizer(
  clientId: string,
  clientSecret: string,
  sessionSecret: string,
  fetcher: typeof fetch = (...args) => fetch(...args),
): DriveAuthorizer {
  const sealingKey = importSigningKey(sessionSecret)
    .then((root) => signText(root, 'drive-refresh-token'))
    .then((secret) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)))
    .then((bytes) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']));

  const seal = async (value: string) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sealingKey, new TextEncoder().encode(value));
    return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(data))}`;
  };

  const unseal = async (sealed: string) => {
    const [iv, data] = sealed.split('.').map(fromBase64Url);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await sealingKey, data));
  };

  const request = async (parameters: Record<string, string>) => {
    const response = await fetcher(tokenUrl, {
      method: 'POST',
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...parameters }),
    });
    if (response.ok) return tokensSchema.parse(await response.json());
    const { error } = errorSchema.catch({ error: String(response.status) }).parse(await response.json().catch(() => null));
    if (error === 'invalid_grant' || error === 'redirect_uri_mismatch') return error;
    throw new Error(`Google token endpoint responded with ${error}`);
  };

  const exchange = (code: string, redirectUri: string) =>
    request({ grant_type: 'authorization_code', code, redirect_uri: redirectUri });

  return {
    async connect(code, origin) {
      let tokens = await exchange(code, origin);
      if (tokens === 'redirect_uri_mismatch') tokens = await exchange(code, 'postmessage');
      if (typeof tokens === 'string') return null;
      return {
        accessToken: tokens.access_token,
        expiresIn: tokens.expires_in,
        sealedRefreshToken: tokens.refresh_token && (await seal(tokens.refresh_token)),
      };
    },

    async refresh(sealedRefreshToken) {
      const tokens = await request({ grant_type: 'refresh_token', refresh_token: await unseal(sealedRefreshToken) });
      return typeof tokens === 'string' ? null : { accessToken: tokens.access_token, expiresIn: tokens.expires_in };
    },
  };
}
