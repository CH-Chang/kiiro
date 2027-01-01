const codePattern = /^[A-Z0-9]{1,32}$/i;

export const toInviteCode = (value: unknown) => (typeof value === 'string' && codePattern.test(value) ? value.toUpperCase() : undefined);

export const inviteLink = (server: string, code: string) => `${server}/ledgers?invite=${encodeURIComponent(code)}`;

export function readInvite(scanned: string, server: string): string {
  const text = scanned.trim();
  const url = URL.canParse(text) ? new URL(text) : null;
  const code = toInviteCode(url ? url.searchParams.get('invite') : text);
  if (!code) throw new Error('這不是 KIIRO 的帳本邀請');
  if (url && url.origin !== server) throw new Error(`這本帳本在另一個伺服器(${url.host}),請先更換連線方式`);
  return code;
}
