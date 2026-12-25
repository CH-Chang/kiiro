import type { NonceGuard } from '@kiiro/core';
import { verifyRequest } from '@kiiro/core/signing';

const tolerance = 5 * 60 * 1000;
const noncePattern = /^[\w-]{16,64}$/;
const datePattern = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/;

export type SignatureResult = 'valid' | 'invalid' | 'stale' | 'replayed';

export async function checkSignature(
  request: Request,
  body: Uint8Array<ArrayBuffer>,
  session: { id: string; signingKey: CryptoKey },
  claimNonce: NonceGuard,
): Promise<SignatureResult> {
  const date = request.headers.get('X-Date') ?? '';
  const nonce = request.headers.get('X-Nonce') ?? '';
  const signature = request.headers.get('X-Signature') ?? '';
  if (!datePattern.test(date) || !noncePattern.test(nonce)) return 'invalid';

  const { pathname, search } = new URL(request.url);
  const signed = { method: request.method, path: pathname + search, date, nonce, body };
  if (!(await verifyRequest(session.signingKey, signed, signature))) return 'invalid';

  const signedAt = Date.parse(date);
  if (!(Math.abs(Date.now() - signedAt) <= tolerance)) return 'stale';
  return (await claimNonce(`${session.id}:${nonce}`, signedAt + tolerance)) ? 'valid' : 'replayed';
}
