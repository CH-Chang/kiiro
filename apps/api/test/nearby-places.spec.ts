import { importSigningKey, signRequest } from '@kiiro/core/signing';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createPlacesFinder, type FindNearbyPlaces } from '../src/nearby-places.js';

const here = { latitude: 25.033964, longitude: 121.564468 };

async function createClient(findNearbyPlaces?: FindNearbyPlaces) {
  const app = createApp({
    store: createMemoryStore(),
    claimNonce: createMemoryNonceGuard(),
    verifyIdentity: async (name) => ({ subject: name, email: `${name}@example.com`, emailVerified: true, name, photoUrl: null }),
    sessionSecret: 'x'.repeat(32),
    googleClientId: 'client',
    secureCookies: true,
    findNearbyPlaces,
  });
  const headers = { 'Content-Type': 'application/json' };
  const signIn = await app.request('/api/session', {
    method: 'POST',
    headers,
    body: JSON.stringify({ credential: 'alice', native: true }),
  });
  const { token, signingKey } = await signIn.json();
  const path = '/api/places/nearby';
  const find = async (value: unknown) => {
    const body = JSON.stringify(value);
    const date = new Date().toISOString();
    const nonce = crypto.randomUUID();
    const request = { method: 'POST', path, date, nonce, body: new TextEncoder().encode(body) };
    const signature = await signRequest(await importSigningKey(signingKey), request);
    return app.request(path, {
      method: 'POST',
      body,
      headers: { ...headers, Authorization: `Bearer ${token}`, 'X-Date': date, 'X-Nonce': nonce, 'X-Signature': signature },
    });
  };
  return { app, path, headers, find };
}

it('asks Google for the smallest field set around a rounded position', async () => {
  const fetcher = vi.fn<typeof fetch>(async () => Response.json({ places: [{ displayName: { text: '街角超商' } }, {}] }));
  expect(await createPlacesFinder('key', fetcher)(here)).toEqual(['街角超商']);
  const [url, init] = fetcher.mock.calls[0];
  expect(url).toBe('https://places.googleapis.com/v1/places:searchNearby');
  expect(init!.headers).toMatchObject({ 'X-Goog-Api-Key': 'key', 'X-Goog-FieldMask': 'places.displayName,places.primaryType' });
  expect(JSON.parse(init!.body as string).locationRestriction.circle.center).toEqual({ latitude: 25.034, longitude: 121.564 });
});

it('treats an empty Google response as no places and reports failures', async () => {
  expect(await createPlacesFinder('key', async () => Response.json({}))(here)).toEqual([]);
  await expect(createPlacesFinder('key', async () => new Response('', { status: 403 }))(here)).rejects.toThrow('403');
});

it('serves places only to signed requests with valid coordinates', async () => {
  const findNearbyPlaces = vi.fn(async () => ['街角超商']);
  const { app, path, headers, find } = await createClient(findNearbyPlaces);
  expect((await app.request(path, { method: 'POST', headers, body: JSON.stringify(here) })).status).toBe(401);
  for (const value of [null, {}, { ...here, latitude: 91 }, { ...here, longitude: '121' }, { ...here, radius: 5000 }]) {
    expect((await find(value)).status).toBe(400);
  }
  expect(findNearbyPlaces).not.toHaveBeenCalled();
  const response = await find(here);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ names: ['街角超商'] });
});

it('announces whether places are available and hides upstream errors', async () => {
  const available = async (finder?: FindNearbyPlaces) => {
    const { app, find } = await createClient(finder);
    const { nearbyPlaces } = await (await app.request('/api/config')).json();
    return { nearbyPlaces, response: await find(here) };
  };
  const without = await available();
  expect(without.nearbyPlaces).toBe(false);
  expect(await without.response.json()).toEqual({ names: [] });
  const failing = await available(async () => {
    throw new Error('secret detail');
  });
  expect(failing.nearbyPlaces).toBe(true);
  expect(failing.response.status).toBe(502);
  expect(await failing.response.text()).not.toContain('secret');
});
