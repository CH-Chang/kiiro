import { z } from 'zod';
import { createSealer } from './sealing.js';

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

export function createDriveAuthorizer(
  clientId: string,
  clientSecret: string,
  sessionSecret: string,
  fetcher: typeof fetch = (...args) => fetch(...args),
): DriveAuthorizer {
  const { seal, unseal } = createSealer(sessionSecret, 'drive-refresh-token');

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
