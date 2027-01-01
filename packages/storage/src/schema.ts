import type { Entities, EntityName } from '@kiiro/core';

export type ColumnType = 'text' | 'nullableText' | 'number' | 'boolean' | 'json';

type Schema = { [K in EntityName]: { [Field in keyof Entities[K]]-?: ColumnType } };

export const schema: Schema = {
  users: { id: 'text', googleSubject: 'nullableText', email: 'text', name: 'text', photoUrl: 'nullableText' },
  ledgers: {
    id: 'text',
    name: 'text',
    shared: 'boolean',
    statementDay: 'number',
    inviteCode: 'nullableText',
    closings: 'json',
    ignoreRewards: 'boolean',
    ignoredRules: 'json',
  },
  memberships: { id: 'text', ledgerId: 'text', userId: 'text', role: 'text', accepted: 'boolean' },
  cards: {
    id: 'text',
    userId: 'text',
    catalogId: 'nullableText',
    bankCode: 'text',
    bankName: 'text',
    name: 'text',
    imageUrl: 'nullableText',
    note: 'text',
    overseasFeeRate: 'number',
    archived: 'boolean',
    statementDay: 'number',
    rounding: 'text',
    planPolicy: 'text',
    planSwitches: 'json',
    rules: 'json',
    caps: 'json',
    owned: 'boolean',
    postingDays: 'number',
    kind: 'text',
  },
  categories: { id: 'text', userId: 'text', name: 'text', icon: 'text', color: 'text', parentId: 'nullableText' },
  channels: { id: 'text', userId: 'text', categoryId: 'text', name: 'text', region: 'nullableText' },
  transactions: {
    id: 'text',
    userId: 'text',
    cardId: 'nullableText',
    paymentToolId: 'text',
    channelId: 'nullableText',
    categoryId: 'nullableText',
    channelName: 'text',
    paymentName: 'text',
    amount: 'number',
    overseas: 'boolean',
    fee: 'number',
    date: 'text',
    note: 'text',
    rewards: 'json',
    createdAt: 'text',
    postedOn: 'nullableText',
  },
  postings: { id: 'text', ledgerId: 'text', transactionId: 'text', date: 'text' },
  paymentTools: { id: 'text', userId: 'text', name: 'text', needsCard: 'boolean' },
};

export const addedColumns: Partial<Record<EntityName, Record<string, boolean | number | string | null>>> = {
  ledgers: { closings: '[]', ignoreRewards: false, ignoredRules: '[]' },
  memberships: { accepted: true },
  cards: { owned: true, postingDays: 0, kind: 'card' },
  categories: { parentId: null },
  channels: { region: null },
  transactions: { postedOn: null },
};

export const collections = Object.keys(schema) as EntityName[];

export const columnsOf = (collection: EntityName) => schema[collection] as Record<string, ColumnType>;
