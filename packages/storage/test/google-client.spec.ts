import { expect, it } from 'vitest';
import { createGoogleRequest, createSpreadsheet, findSpreadsheet } from '../src/google-sheets/index.js';
import { createFakeGoogle } from './fake-google.js';

const failure = (status: number, reason = '') => Response.json({ error: { errors: [{ reason }] } }, { status });

function open(...failures: Response[]) {
  const google = createFakeGoogle();
  google.state.failures = failures;
  const pauses: number[] = [];
  const rejected: (string | undefined)[] = [];
  const request = createGoogleRequest(
    async (token) => `token${rejected.push(token)}`,
    google.fetcher,
    async (milliseconds) => void pauses.push(milliseconds),
  );
  return { ...google, request, pauses, rejected };
}

it('waits longer before each retry when Google is busy', async () => {
  const { request, pauses } = open(failure(429), failure(503), failure(403, 'userRateLimitExceeded'));
  expect(await findSpreadsheet(request)).toBeNull();
  expect(pauses.map((pause) => Math.floor(pause / 1000))).toEqual([1, 2, 4]);
});

it('stops retrying after three attempts', async () => {
  const { request, state } = open(...Array.from({ length: 5 }, () => failure(503)));
  await expect(findSpreadsheet(request)).rejects.toMatchObject({ status: 503 });
  expect(state.requests).toBe(4);
});

it('replaces a rejected token once', async () => {
  const recovered = open(failure(401));
  await findSpreadsheet(recovered.request);
  expect(recovered.rejected).toEqual([undefined, 'token1']);

  const revoked = open(failure(401), failure(401));
  await expect(findSpreadsheet(revoked.request)).rejects.toMatchObject({ status: 401 });
  expect(revoked.pauses).toEqual([]);
});

it('does not retry a permission error', async () => {
  const { request, state } = open(failure(403, 'insufficientPermissions'));
  await expect(findSpreadsheet(request)).rejects.toMatchObject({ status: 403 });
  expect(state.requests).toBe(1);
});

it('opens the same ledger when two devices create one together', async () => {
  const { request } = open();
  const ids = await Promise.all([createSpreadsheet(request), createSpreadsheet(request)]);
  expect(ids).toEqual(['sheet1', 'sheet1']);
});
