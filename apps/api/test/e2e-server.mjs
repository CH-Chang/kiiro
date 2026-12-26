import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createMemoryStore } from '@kiiro/storage/memory';
import { createMemoryAccountSecurity } from '@kiiro/storage/memory/account-security';
import { createMemoryAgentGrants } from '@kiiro/storage/memory/agent-grants';
import { createMemoryNonceGuard } from '@kiiro/storage/memory/nonce-guard';
import { Hono } from 'hono';
import { createApp } from '../dist/app.js';
import { createSiteHeaders } from '../dist/site-headers.js';

const root = '../web/dist';
const standaloneRoot = '../web/dist-standalone';
const server = new Hono();
server.route(
  '/',
  createApp({
    store: createMemoryStore(),
    claimNonce: createMemoryNonceGuard(),
    agentGrants: createMemoryAgentGrants(),
    accountSecurity: createMemoryAccountSecurity(),
    readGuide: async () => 'guide',
    verifyIdentity: async (name) => ({
      subject: name,
      email: `${name}@example.com`,
      emailVerified: true,
      name,
      photoUrl: null,
    }),
    sessionSecret: 'e2e-only-secret-e2e-only-secret-0',
    googleClientId: 'e2e',
    secureCookies: false,
    webOrigins: ['http://localhost:4174'],
  }),
);
server.use(createSiteHeaders(root));
server.use(serveStatic({ root }));
server.get('*', serveStatic({ root, path: 'index.html' }));
serve({ fetch: server.fetch, port: 4173 });

const standalone = new Hono();
const rewriteRequestPath = (path) => path.replace('/kiiro', '');
standalone.use('/kiiro/*', serveStatic({ root: standaloneRoot, rewriteRequestPath }));
standalone.get('/kiiro/*', serveStatic({ root: standaloneRoot, path: 'index.html' }));
serve({ fetch: standalone.fetch, port: 4174 });
