import { DomainError, type DomainErrorCode } from '@kiiro/core';
import { GoogleApiError, type GetAccessToken } from '@kiiro/storage/google-sheets';
import { openDrive } from '../app/drive-gateway.js';

export type Command =
  | { type: 'open'; id: string }
  | { type: 'call'; id: string; path: string; arguments: string }
  | { type: 'token'; id: string; token?: string; status?: number; message?: string };

export type Event =
  | { type: 'ready' }
  | { type: 'result'; id: string; body: string }
  | { type: 'failure'; id: string; status: number; message: string }
  | { type: 'token'; id: string; rejected?: string };

type Drive = Awaited<ReturnType<typeof openDrive>>;
type Methods = Record<string, (...args: unknown[]) => Promise<unknown>>;

class AccessError extends Error {
  constructor(
    readonly status: number,
    message?: string,
  ) {
    super(message);
  }
}

const statuses: Record<DomainErrorCode, number> = { invalid: 400, forbidden: 403, 'not-found': 404, conflict: 409 };

function explain(error: unknown) {
  if (error instanceof DomainError) return { status: statuses[error.code], message: error.message };
  if (error instanceof AccessError) return { status: error.status, message: error.message };
  if (error instanceof GoogleApiError) return { status: error.status, message: 'Google Drive 沒有回應,請稍後再試' };
  if (error instanceof TypeError) return { status: 0, message: '無法連線,請檢查網路後重試' };
  return { status: 500, message: '系統發生錯誤,請稍後再試' };
}

export function createDriveEngine(send: (event: Event) => void) {
  const waiting = new Map<string, (answer: Extract<Command, { type: 'token' }>) => void>();
  let drive: Promise<Drive> | null = null;

  const getToken: GetAccessToken = (rejected) =>
    new Promise((resolve, reject) => {
      const id = crypto.randomUUID();
      waiting.set(id, ({ token, status = 500, message }) => (token ? resolve(token) : reject(new AccessError(status, message))));
      send({ type: 'token', id, rejected });
    });

  const connect = () => {
    if (!drive) {
      const opening = openDrive(getToken);
      drive = opening;
      opening.catch(() => {
        if (drive === opening) drive = null;
      });
    }
    return drive;
  };

  const call = async (path: string, input: string) => {
    const { gateway } = await connect();
    const [group, method] = path.split('/');
    return (gateway as unknown as Record<string, Methods>)[group][method](...(JSON.parse(input) as unknown[]));
  };

  const answer = async (id: string, work: Promise<unknown>) => {
    try {
      send({ type: 'result', id, body: JSON.stringify((await work) ?? null) });
    } catch (error) {
      send({ type: 'failure', id, ...explain(error) });
    }
  };

  return (command: Command) => {
    if (command.type === 'token') {
      waiting.get(command.id)?.(command);
      waiting.delete(command.id);
      return;
    }
    const work = command.type === 'open' ? connect().then(({ user }) => user) : call(command.path, command.arguments);
    return answer(command.id, work);
  };
}
