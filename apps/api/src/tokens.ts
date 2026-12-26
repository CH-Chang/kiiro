import { jwtVerify, SignJWT, type JWTPayload } from 'jose';
import type { z } from 'zod';

export function createTokens(secret: string) {
  const key = new TextEncoder().encode(secret);
  return {
    sign(audience: string, claims: JWTPayload, lifetime?: number) {
      const token = new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuer('kiiro').setAudience(audience).setIssuedAt();
      return (lifetime ? token.setExpirationTime(`${lifetime}s`) : token).sign(key);
    },

    async open<T>(audience: string, token: string | undefined, schema: z.ZodType<T>): Promise<T | null> {
      try {
        const { payload } = await jwtVerify(token ?? '', key, { issuer: 'kiiro', audience, algorithms: ['HS256'] });
        return schema.safeParse(payload).data ?? null;
      } catch {
        return null;
      }
    },
  };
}

export type Tokens = ReturnType<typeof createTokens>;
