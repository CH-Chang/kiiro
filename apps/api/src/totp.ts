const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const algorithm = { name: 'HMAC', hash: 'SHA-1' };
const interval = 30_000;

const toBase32 = (bytes: Uint8Array) => {
  const bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('');
  return (bits.match(/.{5}/g) ?? []).map((group) => alphabet[parseInt(group, 2)]).join('');
};

const fromBase32 = (text: string) => {
  const bits = Array.from(text, (character) => alphabet.indexOf(character).toString(2).padStart(5, '0')).join('');
  return Uint8Array.from(bits.match(/.{8}/g) ?? [], (group) => parseInt(group, 2));
};

export const createRandomCode = (bytes: number) => toBase32(crypto.getRandomValues(new Uint8Array(bytes)));

export async function findTotpStep(secret: string, code: string, now = Date.now()): Promise<number | null> {
  const key = await crypto.subtle.importKey('raw', fromBase32(secret), algorithm, false, ['sign']);
  const current = Math.floor(now / interval);
  for (const step of [current, current - 1, current + 1]) {
    const counter = new DataView(new ArrayBuffer(8));
    counter.setBigUint64(0, BigInt(step));
    const digest = new DataView(await crypto.subtle.sign('HMAC', key, counter));
    const value = digest.getUint32(digest.getUint8(19) & 15) & 0x7fffffff;
    if (String(value % 1_000_000).padStart(6, '0') === code) return step;
  }
  return null;
}
