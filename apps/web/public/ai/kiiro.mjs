import { spawn } from 'node:child_process';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const folder = join(homedir(), '.kiiro');
const file = join(folder, 'agent.json');

const load = () => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error('尚未連線,請先執行 connect');
  }
};

const store = (state) => {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  writeFileSync(file, JSON.stringify(state), { mode: 0o600 });
};

async function post(url, body, headers = {}) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return { status: response.status, result };
}

function openBrowser(url) {
  const [command, ...args] =
    { win32: ['rundll32', 'url.dll,FileProtocolHandler'], darwin: ['open'] }[process.platform] ?? ['xdg-open'];
  spawn(command, [...args, url], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}

async function connect(address, name = 'AI 助理') {
  const server = new URL(address).origin;
  const { result } = await post(`${server}/api/agents/request`, '{}');
  store({ server, deviceCode: result.deviceCode });
  const url = `${server}/connect?${new URLSearchParams({ code: result.userCode, name })}`;
  openBrowser(url);
  return { code: result.userCode, url, next: '請使用者核對代碼並按下同意,然後執行 wait' };
}

async function wait() {
  const { server, deviceCode } = load();
  if (!deviceCode) return { connected: true };
  for (const deadline = Date.now() + 90_000; Date.now() < deadline; await sleep(3000)) {
    const { status, result } = await post(`${server}/api/agents/token`, JSON.stringify({ deviceCode }));
    if (status !== 200) continue;
    store({ server, ...result });
    return { connected: true };
  }
  return { connected: false, next: '使用者尚未同意,請再執行一次 wait' };
}

async function call(group, method, input) {
  const { server, token, signingKey } = load();
  if (!token) throw new Error('尚未完成連線,請執行 wait');
  const body = input ? readFileSync(input, 'utf8').replace(/^\uFEFF/, '') : '[]';
  const path = `/api/agent/${group}/${method}`;
  const date = new Date().toISOString();
  const nonce = randomUUID();
  const digest = createHash('sha256').update(body).digest('hex');
  const signature = createHmac('sha256', signingKey)
    .update(['KIIRO-HMAC-SHA256', 'POST', path, date, nonce, digest].join('\n'))
    .digest('hex');
  const headers = { Authorization: `Bearer ${token}`, 'X-Date': date, 'X-Nonce': nonce, 'X-Signature': signature };
  return (await post(server + path, body, headers)).result;
}

const [command, ...args] = process.argv.slice(2);
const commands = { connect: () => connect(...args), wait };

try {
  const result = await (commands[command] ?? (() => call(command, ...args)))();
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
