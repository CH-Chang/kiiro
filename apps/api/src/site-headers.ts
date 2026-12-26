import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MiddlewareHandler } from 'hono';

export function createSiteHeaders(root: string): MiddlewareHandler {
  const [, ...lines] = readFileSync(join(root, '_headers'), 'utf8').split(/\r?\n/);
  const end = lines.findIndex((line) => !line.startsWith(' '));
  const headers = lines.slice(0, end).map((line) => {
    const separator = line.indexOf(':');
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
  });
  return async (c, next) => {
    for (const [name, value] of headers) c.header(name, value);
    await next();
  };
}
