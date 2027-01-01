import { roundings, type Gateway } from '@kiiro/core';
import { z } from 'zod';

type Schemas = {
  [G in keyof Gateway]: {
    [M in keyof Gateway[G]]: Gateway[G][M] extends (...args: infer A) => unknown ? z.ZodType<A> : never;
  };
};

export const id = z.string().min(1).max(200);
export const text = z.string().max(500);
export const date = z.string().length(10);
export const ids = z.array(id).max(200);

const ledger = z.object({
  name: text,
  shared: z.boolean(),
  statementDay: z.number().nullable(),
  ignoreRewards: z.boolean().optional(),
  ignoredRules: z.array(z.string().min(1).max(401)).max(500).optional(),
});
const assignableRole = z.enum(['editor', 'viewer']);

const period = z.enum(['statement', 'month', 'campaign']);
const positive = z.number().positive().max(1e9);

const match = z.object({
  channelIds: ids.optional(),
  categoryIds: ids.optional(),
  paymentToolIds: ids.optional(),
  excludedChannelIds: ids.optional(),
  excludedCategoryIds: ids.optional(),
  excludedPaymentToolIds: ids.optional(),
  weekdays: z.array(z.number()).max(7).optional(),
  region: z.enum(['domestic', 'overseas']).optional(),
});

export const card = z.object({
  owned: z.boolean().default(true),
  postingDays: z.number().default(0),
  kind: z.enum(['card', 'account']).default('card'),
  catalogId: id.nullable(),
  bankCode: text,
  bankName: text,
  name: text,
  imageUrl: z.string().max(45_000).nullable(),
  note: text,
  overseasFeeRate: z.number(),
  statementDay: z.number(),
  rounding: z.enum(roundings),
  planPolicy: z.enum(['daily', 'month-end']),
  planSwitches: z.array(z.object({ planId: id, from: date })).max(500),
  rules: z
    .array(
      z.object({
        id,
        name: text,
        rate: z.number(),
        unit: z.enum(['cash', 'point', 'mile']),
        unitValue: positive,
        stackGroup: text,
        match,
        capId: id.optional(),
        planId: id.optional(),
        minAmount: z.number().min(0).optional(),
        spendTarget: z
          .object({
            amount: z.number().min(0),
            count: z.number().optional(),
            minPurchase: positive.optional(),
            scope: z.literal('rule').optional(),
            period,
          })
          .optional(),
        requirement: z.object({ period, metIn: z.array(z.string().max(10)).max(500), url: z.string().max(510).optional() }).optional(),
        startDate: date.optional(),
        endDate: date.optional(),
      }),
    )
    .max(100),
  caps: z
    .array(z.object({ id, limit: z.number(), basis: z.enum(['reward', 'spend']), period }))
    .max(100),
});

export const purchase = z.object({
  id,
  cardId: id.nullable(),
  paymentToolId: id,
  channelId: id.nullable(),
  amount: z.number(),
  overseas: z.boolean(),
  date,
  postedOn: date.nullable().optional(),
});

export const procedures: Schemas = {
  users: {
    profile: z.tuple([]),
    rename: z.tuple([text]),
  },
  ledgers: {
    list: z.tuple([]),
    create: z.tuple([ledger]),
    update: z.tuple([id, ledger]),
    close: z.tuple([id, date]),
    reopen: z.tuple([id, date]),
    delete: z.tuple([id]),
    rotateInvite: z.tuple([id]),
    join: z.tuple([text]),
    invitations: z.tuple([]),
    answerInvitation: z.tuple([id, z.boolean()]),
    members: z.tuple([id]),
    addMember: z.tuple([id, z.object({ email: text, role: assignableRole })]),
    changeRole: z.tuple([id, id, assignableRole]),
    transferOwnership: z.tuple([id, id]),
    removeMember: z.tuple([id, id]),
  },
  cards: {
    list: z.tuple([]),
    create: z.tuple([card]),
    update: z.tuple([id, card]),
    delete: z.tuple([id]),
  },
  channels: {
    list: z.tuple([]),
    save: z.tuple([z.object({ id: id.optional(), name: text, categoryId: id, region: z.enum(['domestic', 'overseas']).nullish() })]),
    delete: z.tuple([id]),
    listCategories: z.tuple([]),
    saveCategory: z.tuple([z.object({ id: id.optional(), name: text, icon: text, color: text, parentId: id.nullish() })]),
    deleteCategory: z.tuple([id]),
  },
  paymentTools: {
    list: z.tuple([]),
    save: z.tuple([z.object({ id: id.optional(), name: text, needsCard: z.boolean() })]),
    delete: z.tuple([id]),
  },
  transactions: {
    compareCards: z.tuple([purchase.omit({ cardId: true })]),
    save: z.tuple([purchase.extend({ note: text, ledgerIds: ids })]),
    delete: z.tuple([id]),
    recalculate: z.tuple([id, date]),
    suggest: z.tuple([]),
    capUsage: z.tuple([id, date]),
    targetProgress: z.tuple([id, date]),
    removeFromLedger: z.tuple([id, id]),
    get: z.tuple([id]),
    listLedger: z.tuple([id, z.object({ from: date.optional(), to: date.optional() }).optional()]),
  },
};

export function findProcedure(group: string, method: string): z.ZodType<unknown[]> | undefined {
  if (!Object.hasOwn(procedures, group)) return undefined;
  const methods = procedures[group as keyof Gateway] as unknown as Record<string, z.ZodType<unknown[]>>;
  return Object.hasOwn(methods, method) ? methods[method] : undefined;
}
