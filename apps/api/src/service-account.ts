import type { GetAccessToken } from '@kiiro/storage/google-sheets';
import { importPKCS8, SignJWT } from 'jose';
import { z } from 'zod';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const accountSchema = z.object({ client_email: z.string(), private_key: z.string() });
const tokenSchema = z.object({ access_token: z.string(), expires_in: z.number() });

export function createServiceAccountToken(
  accountJson: string,
  fetcher: typeof fetch = (...args) => fetch(...args),
): GetAccessToken {
  const account = accountSchema.parse(JSON.parse(accountJson));
  let token = '';
  let expiresAt = 0;

  return async (rejected) => {
    if (Date.now() < expiresAt && token !== rejected) return token;
    const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/spreadsheets' })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .setIssuer(account.client_email)
      .setAudience(tokenUrl)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(await importPKCS8(account.private_key, 'RS256'));
    const response = await fetcher(tokenUrl, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    if (!response.ok) throw new Error(`Google token endpoint responded with ${response.status}`);
    const issued = tokenSchema.parse(await response.json());
    token = issued.access_token;
    expiresAt = Date.now() + (issued.expires_in - 60) * 1000;
    return token;
  };
}
