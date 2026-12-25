import { createHash, createHmac } from 'node:crypto';
import { expect, it } from 'vitest';
import { importSigningKey, signRequest, verifyRequest } from '../src/signing/index.js';

const bytes = (text: string) => new TextEncoder().encode(text);
const request = {
  method: 'POST',
  path: '/api/ledgers/list',
  date: '2026-10-05T08:00:00.000Z',
  nonce: 'a-unique-request-id',
  body: bytes('[]'),
};

it('matches an independent HMAC-SHA256 implementation', async () => {
  const digest = createHash('sha256').update('[]').digest('hex');
  const text = ['KIIRO-HMAC-SHA256', 'POST', request.path, request.date, request.nonce, digest].join('\n');
  expect(await signRequest(await importSigningKey('key'), request)).toBe(
    createHmac('sha256', 'key').update(text).digest('hex'),
  );
});

it('rejects a signature when any signed part or the key changes', async () => {
  const key = await importSigningKey('key');
  const signature = await signRequest(key, request);
  expect(await verifyRequest(key, request, signature)).toBe(true);
  const changes = [
    { method: 'GET' },
    { path: '/api/ledgers/create' },
    { date: '2026-10-05T08:00:01.000Z' },
    { nonce: 'another-request-id' },
    { body: bytes('[1]') },
  ];
  for (const change of changes) expect(await verifyRequest(key, { ...request, ...change }, signature)).toBe(false);
  expect(await verifyRequest(await importSigningKey('other'), request, signature)).toBe(false);
  for (const bad of ['', 'zz', signature.slice(2)]) expect(await verifyRequest(key, request, bad)).toBe(false);
});
