import { remove, save, type Card, type Store, type Transaction } from '@kiiro/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { createSqliteStore, storeFactories } from './stores.js';

const card: Card = {
  id: 'card',
  userId: 'user',
  catalogId: null,
  bankCode: '013',
  bankName: 'Bank',
  name: 'Card',
  imageUrl: null,
  note: '',
  archived: false,
  owned: true,
  postingDays: 2,
  kind: 'card',
  overseasFeeRate: 1.5,
  statementDay: 10,
  rounding: 'floor',
  planPolicy: 'daily',
  planSwitches: [{ planId: 'a', from: '2026-10-01' }],
  rules: [{ id: 'r', name: 'R', rate: 1.5, stackGroup: 'base', match: { channelIds: ['c'] }, unit: 'cash', unitValue: 1 }],
  caps: [{ id: 'cap', limit: 200, basis: 'reward', period: 'month' }],
};

const transaction = (id: string, date: string, cardId: string | null = 'card'): Transaction => ({
  id,
  userId: 'user',
  cardId,
  paymentToolId: 'line-pay',
  channelId: null,
  categoryId: null,
  channelName: '',
  paymentName: 'LINE Pay',
  amount: 99.5,
  date,
  note: '',
  overseas: false,
  fee: 0,
  rewards: [],
  createdAt: `${date}T00:00:00Z`,
  postedOn: null,
});

describe.each(storeFactories)('%s store', (_, create) => {
  let store: Store;

  beforeEach(async () => {
    store = await create();
  });

  it('round-trips nested, boolean and null values', async () => {
    await store.commit([save('cards', card)]);
    expect(await store.cards.get('card')).toEqual(card);
    expect(await store.cards.find({ where: { archived: false, catalogId: null } })).toEqual([card]);
    expect(await store.cards.get('missing')).toBeNull();
  });

  it('updates and removes by id', async () => {
    await store.commit([save('cards', card)]);
    await store.commit([save('cards', { ...card, name: 'Renamed' })]);
    expect((await store.cards.find()).map((item) => item.name)).toEqual(['Renamed']);
    await store.commit([remove('cards', 'card')]);
    expect(await store.cards.find()).toEqual([]);
  });

  it('combines filters, inclusive ranges, ordering and limits', async () => {
    await store.commit([
      save('transactions', transaction('a', '2026-10-01')),
      save('transactions', transaction('b', '2026-10-31')),
      save('transactions', transaction('c', '2026-11-01')),
      save('transactions', transaction('d', '2026-10-15', null)),
    ]);
    const found = await store.transactions.find({
      where: { cardId: 'card' },
      range: { field: 'date', from: '2026-10-01', to: '2026-10-31' },
      orderBy: { field: 'date', direction: 'desc' },
    });
    expect(found.map((item) => item.id)).toEqual(['b', 'a']);
    expect(await store.transactions.find({ orderBy: { field: 'date', direction: 'asc' }, limit: 1 })).toHaveLength(1);
  });

  it('matches lists of any size and treats an empty list as no match', async () => {
    await store.commit([save('transactions', transaction('a', '2026-10-01'))]);
    const ids = ['a', ...Array.from({ length: 500 }, (_, index) => `missing-${index}`)];
    expect(await store.transactions.find({ where: { id: ids } })).toHaveLength(1);
    expect(await store.transactions.find({ where: { id: [] } })).toEqual([]);
  });
});

describe('sqlite store', () => {
  it('rolls back the whole commit when one change fails', async () => {
    const store = await createSqliteStore();
    const user = { id: 'a', googleSubject: null, email: 'same@example.com', name: 'A', photoUrl: null };
    await expect(store.commit([save('users', user), save('users', { ...user, id: 'b' })])).rejects.toThrow();
    expect(await store.users.find()).toEqual([]);
  });

  it('rejects unknown columns instead of building SQL from them', async () => {
    const store = await createSqliteStore();
    const where = { 'id" OR 1=1 --': 'x' } as object;
    await expect(store.users.find({ where })).rejects.toThrow('Unknown column');
  });
});
