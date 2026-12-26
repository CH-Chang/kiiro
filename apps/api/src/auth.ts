import type { GoogleIdentity } from '@kiiro/core';
import { importSigningKey, signText } from '@kiiro/core/signing';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';

export interface Session {
  id: string;
  subject: string;
  issuedAt: number;
  signingKey: CryptoKey;
}

export type VerifyIdentity = (credential: string) => Promise<GoogleIdentity>;

export const sessionLifetime = 60 * 60 * 24 * 30;
export const driveSessionLifetime = 60 * 60 * 24 * 180;

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export const createGoogleVerifier =
  (clientIds: string[]): VerifyIdentity =>
  async (credential) => {
    const { payload } = await jwtVerify(credential, googleKeys, {
      audience: clientIds,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
    });
    return {
      subject: payload.sub!,
      email: String(payload.email ?? ''),
      emailVerified: payload.email_verified === true,
      name: String(payload.name ?? ''),
      photoUrl: typeof payload.picture === 'string' ? payload.picture : null,
    };
  };

export function createSessions(secret: string, audience = 'kiiro', lifetime = sessionLifetime) {
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  const key = new TextEncoder().encode(secret);
  const claims = { issuer: 'kiiro', audience };

  const root = importSigningKey(secret);
  const deriveSigningKey = async (sessionId: string) => signText(await root, `signing:${sessionId}`);

  return {
    async issue(subject: string, id: string = crypto.randomUUID(), at = Date.now()) {
      const token = await new SignJWT({ at })
        .setProtectedHeader({ alg: 'HS256' })
        .setJti(id)
        .setSubject(subject)
        .setIssuer(claims.issuer)
        .setAudience(claims.audience)
        .setIssuedAt()
        .setExpirationTime(`${lifetime}s`)
        .sign(key);
      return { token, signingKey: await deriveSigningKey(id) };
    },

    async read(token: string | undefined): Promise<Session | null> {
      if (!token) return null;
      try {
        const { payload } = await jwtVerify(token, key, { ...claims, algorithms: ['HS256'] });
        const { jti: id, sub: subject, iat = 0, at = iat * 1000 } = payload;
        if (!id || !subject) return null;
        return { id, subject, issuedAt: Number(at), signingKey: await importSigningKey(await deriveSigningKey(id)) };
      } catch {
        return null;
      }
    },
  };
}
