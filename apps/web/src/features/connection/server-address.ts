const timeout = 10_000;

export function normalizeServerUrl(input: string): string {
  const text = input.trim();
  const address = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  const url = URL.canParse(address) ? new URL(address) : null;
  if (!url?.hostname || url.username || url.password) throw new Error('網址格式不正確');
  if (url.protocol !== 'https:') throw new Error('為了保護帳目,只能連線到 https 網址');
  return url.origin;
}

async function read(url: string): Promise<Record<string, unknown> | null> {
  const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(timeout) }).catch(() => {
    throw new Error('連不到伺服器,請檢查網址與網路');
  });
  return response.ok ? response.json().catch(() => null) : null;
}

export async function findServer(input: string): Promise<string> {
  const server = normalizeServerUrl(input);
  const [health, config] = await Promise.all([read(`${server}/api/health`), read(`${server}/api/config`)]);
  if (health?.ok !== true || typeof config?.googleClientId !== 'string') {
    throw new Error('這個網址不是 KIIRO 伺服器');
  }
  return server;
}
