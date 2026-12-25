export type GetAccessToken = () => Promise<string>;

export class GoogleApiError extends Error {
  override readonly name = 'GoogleApiError';

  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type GoogleRequest = <T>(url: string, body?: unknown) => Promise<T>;

export const createGoogleRequest =
  (getAccessToken: GetAccessToken, fetcher: typeof fetch = (...args) => fetch(...args)): GoogleRequest =>
  async <T>(url: string, body?: unknown) => {
    const response = await fetcher(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${await getAccessToken()}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new GoogleApiError(response.status, `Google API responded with ${response.status}`);
    return (await response.json()) as T;
  };
