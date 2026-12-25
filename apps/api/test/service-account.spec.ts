import { exportPKCS8, exportSPKI, generateKeyPair, importSPKI, jwtVerify } from 'jose';
import { expect, it } from 'vitest';
import { createServiceAccountToken } from '../src/service-account.js';

it('signs an assertion once and reuses the token', async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const verifyKey = await importSPKI(await exportSPKI(publicKey), 'RS256');
  let calls = 0;
  const getToken = createServiceAccountToken(
    JSON.stringify({ client_email: 'bot@example.com', private_key: await exportPKCS8(privateKey) }),
    async (url, init) => {
      calls += 1;
      const assertion = (init!.body as URLSearchParams).get('assertion')!;
      const { payload } = await jwtVerify(assertion, verifyKey, { audience: String(url), issuer: 'bot@example.com' });
      expect(payload.scope).toBe('https://www.googleapis.com/auth/spreadsheets');
      return Response.json({ access_token: 'token', expires_in: 3600 });
    },
  );
  expect([await getToken(), await getToken()]).toEqual(['token', 'token']);
  expect(calls).toBe(1);
  await getToken('token');
  expect(calls).toBe(2);
});
