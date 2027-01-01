import type { AgentGrant, AgentGrants, Card, Gateway, LedgerView } from '@kiiro/core';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { createSessions, sessionLifetime, type Session } from './auth.js';

type Authenticated = { session: Session; input: unknown };

interface AgentOptions {
  grants: AgentGrants;
  sessionSecret: string;
  createCode: () => string;
  authenticate: (c: Context, sessions?: ReturnType<typeof createSessions>) => Promise<Authenticated | Response>;
  approveGrant: (session: Session, grant: AgentGrant, code: string) => Promise<boolean>;
  listCards: (userId: string) => Promise<Card[]>;
  listLedgers: (userId: string) => Promise<LedgerView[]>;
  callProcedure: (c: Context, userId: string, input: unknown, hiddenFields?: Set<string>) => Promise<Response>;
}

const requestLifetime = 600;

const allowed: { [G in keyof Gateway]?: (keyof Gateway[G])[] } = {
  ledgers: ['list', 'update'],
  cards: ['list', 'create', 'update'],
  channels: ['list', 'save', 'listCategories', 'saveCategory'],
  paymentTools: ['list', 'save'],
  transactions: ['compareCards', 'save', 'suggest', 'capUsage', 'targetProgress', 'recalculate', 'get', 'listLedger'],
};

export const hiddenFields = new Set(['inviteCode', 'imageUrl']);

const claimSchema = z.object({ deviceCode: z.string().max(2048) });
const approvalSchema = z.object({ code: z.string().regex(/^[A-Z2-9]{8}$/), name: z.string().trim().min(1).max(50) });
const revocationSchema = z.object({ id: z.string().max(100) });

const fieldsSchema = z.record(z.string(), z.unknown());
const creationSchema = z.tuple([fieldsSchema]);
const changesSchema = z.tuple([z.string(), fieldsSchema]);
const ledgerChangesSchema = z.tuple([
  z.string(),
  z.strictObject({
    name: z.string().max(500).optional(),
    statementDay: z.number().nullable().optional(),
    ignoreRewards: z.boolean().optional(),
    ignoredRules: z.array(z.string().min(1).max(401)).max(500).optional(),
  }),
]);

export const mergeLedger = (
  current: LedgerView,
  changes: { name?: string; statementDay?: number | null; ignoreRewards?: boolean; ignoredRules?: string[] },
) => ({
  name: changes.name ?? current.name,
  shared: current.shared,
  statementDay: changes.statementDay === undefined ? current.statementDay : changes.statementDay,
  ignoreRewards: changes.ignoreRewards ?? current.ignoreRewards,
  ignoredRules: changes.ignoredRules ?? current.ignoredRules,
});

const isAllowed = (group: string, method: string) =>
  Object.hasOwn(allowed, group) && (allowed[group as keyof Gateway] as string[]).includes(method);

export const mergeCard = (current: Card | undefined, changes: object) => ({ ...current, ...changes, imageUrl: current?.imageUrl ?? null });

export function createAgentRoutes({ grants, sessionSecret, createCode, authenticate, approveGrant, listCards, listLedgers, callProcedure }: AgentOptions) {
  const requests = createSessions(sessionSecret, 'kiiro-agent-request', requestLifetime);
  const sessions = createSessions(sessionSecret, 'kiiro-agent');
  const app = new Hono();

  function newCard(input: unknown) {
    const creation = creationSchema.safeParse(input);
    return creation.success ? [mergeCard(undefined, creation.data[0])] : input;
  }

  async function updatedCard(userId: string, input: unknown) {
    const update = changesSchema.safeParse(input);
    if (!update.success) return input;
    const [cardId, changes] = update.data;
    const card = (await listCards(userId)).find(({ id }) => id === cardId);
    return [cardId, mergeCard(card, changes)];
  }

  async function updatedLedger(userId: string, input: unknown) {
    const update = ledgerChangesSchema.safeParse(input);
    if (!update.success) return null;
    const [ledgerId, changes] = update.data;
    const ledger = (await listLedgers(userId)).find(({ id }) => id === ledgerId);
    if (!ledger) return null;
    return [ledgerId, mergeLedger(ledger, changes)];
  }

  app.post('/agents/request', async (c) => {
    const userCode = createCode();
    const { token } = await requests.issue(userCode);
    return c.json({ deviceCode: token, userCode, expiresIn: requestLifetime });
  });

  app.post('/agents/token', async (c) => {
    const body = claimSchema.safeParse(await c.req.json().catch(() => null));
    const request = body.success ? await requests.read(body.data.deviceCode) : null;
    if (!request) return c.json({ message: '連線代碼已過期,請重新連線' }, 400);
    const grant = await grants.claim(request.subject, Date.now() - requestLifetime * 1000);
    return grant ? c.json(await sessions.issue(grant.userId, grant.id)) : c.json({ pending: true }, 202);
  });

  app.post('/agents/approve', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    const approval = approvalSchema.safeParse(request.input);
    if (!approval.success) return c.json({ message: '連線代碼或名稱不正確' }, 400);
    const { code, name } = approval.data;
    const now = Date.now();
    await grants.purge(now - sessionLifetime * 1000);
    const grant = { id: crypto.randomUUID(), userId: request.session.subject, name, createdAt: now };
    return (await approveGrant(request.session, grant, code)) ? c.json(null) : c.json({ message: '請先登入' }, 401);
  });

  app.post('/agents/list', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    const active = await grants.list(request.session.subject);
    return c.json(active.map(({ id, name, createdAt }) => ({ id, name, createdAt })));
  });

  app.post('/agents/revoke', async (c) => {
    const request = await authenticate(c);
    if (request instanceof Response) return request;
    const target = revocationSchema.safeParse(request.input);
    if (!target.success) return c.json({ message: '輸入資料格式不正確' }, 400);
    await grants.revoke(request.session.subject, target.data.id);
    return c.json(null);
  });

  app.post('/agent/:group/:method', async (c) => {
    const request = await authenticate(c, sessions);
    if (request instanceof Response) return request;
    if (!(await grants.isActive(request.session.id))) return c.json({ message: '使用者已中斷連線' }, 401);
    const { group, method } = c.req.param();
    if (!isAllowed(group, method)) return c.json({ message: 'AI 助理不能使用此功能' }, 403);
    const { subject } = request.session;
    let { input } = request;
    if (group === 'cards' && method === 'create') input = newCard(input);
    if (group === 'cards' && method === 'update') input = await updatedCard(subject, input);
    if (group === 'ledgers' && method === 'update') {
      const merged = await updatedLedger(subject, input);
      if (!merged) return c.json({ message: '找不到帳本或輸入欄位不允許修改' }, 400);
      input = merged;
    }
    return callProcedure(c, subject, input, hiddenFields);
  });

  return app;
}
