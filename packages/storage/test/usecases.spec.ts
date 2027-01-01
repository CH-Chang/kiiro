import { createUsecases, personalLedgerId, type CardInput, type RewardRule, type Store, type TransactionInput, type Usecases } from '@kiiro/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { storeFactories } from './stores.js';

const cardInput = (overrides: Partial<CardInput> = {}): CardInput => ({
  catalogId: null,
  bankCode: '013',
  bankName: '測試銀行',
  name: '測試卡',
  imageUrl: null,
  note: '',
  overseasFeeRate: 1.5,
  statementDay: 10,
  rounding: 'floor',
  planPolicy: 'daily',
  planSwitches: [],
  rules: [{ id: 'base', name: '基本', rate: 1, stackGroup: 'base', match: {}, unit: 'cash', unitValue: 1 }],
  caps: [],
  owned: true,
  postingDays: 0,
  kind: 'card',
  ...overrides,
});

describe.each(storeFactories)('usecases on %s', (_, createStore) => {
  let store: Store;
  let app: Usecases;
  let alice: string;
  let bob: string;

  const signIn = async (name: string) =>
    (
      await app.users.signIn({
        subject: name,
        email: `${name}@example.com`,
        emailVerified: true,
        name,
        photoUrl: null,
      })
    ).id;

  const purchase = (overrides: Partial<TransactionInput> = {}): TransactionInput => ({
    id: 'tx',
    cardId: null,
    paymentToolId: 'cash',
    channelId: null,
    amount: 1000,
    overseas: false,
    date: '2026-10-05',
    note: '',
    ledgerIds: [personalLedgerId(alice)],
    ...overrides,
  });

  beforeEach(async () => {
    let sequence = 0;
    store = await createStore();
    app = createUsecases({
      store,
      createId: () => `id-${++sequence}`,
      createInviteCode: () => `INVITE${++sequence}`,
      now: () => new Date(Date.UTC(2026, 9, 5, 0, 0, ++sequence)),
    });
    alice = await signIn('alice');
    bob = await signIn('bob');
  });

  const shareLedger = async (role: 'editor' | 'viewer' = 'editor') => {
    const ledger = await app.ledgers.create(alice, { name: '家庭', shared: true, statementDay: null });
    await app.ledgers.join(bob, ledger.inviteCode!);
    if (role === 'viewer') await app.ledgers.changeRole(alice, ledger.id, bob, role);
    return ledger;
  };

  describe('transactions', () => {
    const cashRule = (overrides: Partial<RewardRule>): RewardRule => ({
      id: 'r', name: '加碼', rate: 5, unit: 'cash', unitValue: 1, stackGroup: 'bonus', match: {}, ...overrides,
    });
    const rewards = async () =>
      Object.fromEntries((await app.transactions.listLedger(alice, personalLedgerId(alice))).map((item) => [item.id, item.reward]));

    it('applies a spend target to the whole period, forwards and backwards', async () => {
      const rules = [cashRule({ spendTarget: { amount: 2500, period: 'month' } })];
      const card = await app.cards.create(alice, cardInput({ rules }));
      const spend = (id: string, date: string) =>
        app.transactions.save(alice, purchase({ id, date, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('sep', '2026-09-30');
      await spend('a', '2026-10-05');
      await spend('b', '2026-10-06');
      expect(await rewards()).toEqual({ sep: 0, a: 0, b: 0 });
      await spend('c', '2026-10-20');
      expect(await rewards()).toEqual({ sep: 0, a: 50, b: 50, c: 50 });
      await app.transactions.delete(alice, 'b');
      expect(await rewards()).toEqual({ sep: 0, a: 0, c: 0 });
    });

    it('keeps recorded rewards when another purchase is saved on a card without caps', async () => {
      const card = await app.cards.create(alice, cardInput());
      await app.transactions.save(alice, purchase({ id: 'old', cardId: card.id, paymentToolId: 'physical-card' }));
      await app.cards.update(alice, card.id, cardInput({ rules: [cashRule({ rate: 3 })] }));
      await app.transactions.save(alice, purchase({ id: 'new', cardId: card.id, paymentToolId: 'physical-card' }));
      const entries = await app.transactions.listLedger(alice, personalLedgerId(alice));
      expect(Object.fromEntries(entries.map(({ id, reward }) => [id, reward]))).toEqual({ old: 10, new: 30 });
    });

    it('edits a purchase whose channel and payment tool were deleted', async () => {
      const [{ id: categoryId }] = await app.channels.listCategories(alice);
      const channel = await app.channels.save(alice, { name: '舊店', categoryId });
      const tool = await app.paymentTools.save(alice, { name: '禮券', needsCard: false });
      const input = purchase({ channelId: channel.id, paymentToolId: tool.id });
      await app.transactions.save(alice, input);
      await app.channels.delete(alice, channel.id);
      await app.paymentTools.delete(alice, tool.id);
      expect(await app.transactions.save(alice, { ...input, note: '補記' })).toMatchObject({
        channelName: '舊店', categoryId, paymentName: '禮券', note: '補記',
      });
      await expect(app.transactions.save(alice, { ...input, id: 'other' })).rejects.toMatchObject({ code: 'not-found' });
    });

    it('recalculates saved purchases after a rule changes', async () => {
      const card = await app.cards.create(alice, cardInput({ rules: [cashRule({ rate: 1 })] }));
      for (const [id, date] of [['old', '2026-09-05'], ['new', '2026-10-05']]) {
        await app.transactions.save(alice, purchase({ id, date, cardId: card.id, paymentToolId: 'line-pay' }));
      }
      await app.cards.update(alice, card.id, cardInput({ rules: [cashRule({ rate: 3 })] }));
      expect(await rewards()).toEqual({ old: 10, new: 10 });
      expect(await app.transactions.recalculate(alice, card.id, '2026-10-01')).toBe(1);
      expect(await rewards()).toEqual({ old: 10, new: 30 });
      await expect(app.transactions.recalculate(bob, card.id, '2026-10-01')).rejects.toMatchObject({ code: 'not-found' });
    });

    it('adds the overseas fee to the net amount', async () => {
      const card = await app.cards.create(alice, cardInput({ rules: [cashRule({ rate: 3, match: { region: 'overseas' } })] }));
      const input = purchase({ cardId: card.id, paymentToolId: 'physical-card', overseas: true });
      expect(await app.transactions.compareCards(alice, input)).toMatchObject([{ cardId: card.id, fee: 15, net: 985 }]);
      expect(await app.transactions.save(alice, input)).toMatchObject({ fee: 15, reward: 30, net: 985 });
      expect(await app.transactions.get(alice, 'tx')).toMatchObject({ overseas: true });
    });

    it('supports custom payment tools and drops rules that only covered a deleted one', async () => {
      const tool = await app.paymentTools.save(alice, { name: '校園卡', needsCard: true });
      expect((await app.paymentTools.list(bob)).some((item) => item.id === tool.id)).toBe(false);
      const card = await app.cards.create(alice, cardInput({ rules: [cashRule({ match: { paymentToolIds: [tool.id] } })] }));
      const input = purchase({ cardId: card.id, paymentToolId: tool.id });
      expect((await app.transactions.save(alice, input)).reward).toBe(50);
      await expect(app.transactions.save(bob, { ...input, id: 'other' })).rejects.toMatchObject({ code: 'not-found' });
      await expect(app.paymentTools.delete(alice, 'line-pay')).rejects.toMatchObject({ code: 'invalid' });
      await app.paymentTools.delete(alice, tool.id);
      expect((await app.cards.list(alice))[0].rules).toEqual([]);
      expect(await rewards()).toEqual({ tx: 50 });
    });

    it('rewards the whole month once enough purchases are saved', async () => {
      const spendTarget = { amount: 0, count: 3, minPurchase: 100, period: 'month' } as const;
      const card = await app.cards.create(alice, cardInput({ rules: [cashRule({ spendTarget })] }));
      const spend = (id: string, amount: number) =>
        app.transactions.save(alice, purchase({ id, amount, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('a', 1000);
      await spend('small', 50);
      await spend('b', 1000);
      expect(await app.transactions.targetProgress(alice, card.id, '2026-10-31')).toEqual({ [card.rules[0].id]: { amount: 2000, count: 2 } });
      expect((await rewards()).a).toBe(0);
      await spend('c', 1000);
      expect(await rewards()).toMatchObject({ a: 50, b: 50, c: 50 });
      await app.transactions.delete(alice, 'b');
      expect((await rewards()).a).toBe(0);
      await expect(app.transactions.targetProgress(bob, card.id, '2026-10-31')).rejects.toMatchObject({ code: 'not-found' });
    });

    it('leaves the rewards of an ended campaign alone', async () => {
      const spendTarget = { amount: 1000, period: 'campaign' } as const;
      const campaign = cashRule({ spendTarget, startDate: '2026-10-01', endDate: '2026-10-31' });
      const card = await app.cards.create(alice, cardInput({ rules: [campaign] }));
      const spend = (id: string, date: string) =>
        app.transactions.save(alice, purchase({ id, date, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('a', '2026-10-05');
      await app.cards.update(alice, card.id, cardInput({ rules: [{ ...campaign, rate: 1 }] }));
      await spend('b', '2026-11-05');
      expect(await rewards()).toEqual({ a: 50, b: 0 });
      const undated = cardInput({ rules: [cashRule({ spendTarget })] });
      await expect(app.cards.update(alice, card.id, undated)).rejects.toMatchObject({ code: 'invalid' });
    });

    it('pays from an account or a balance only with tools that allow it', async () => {
      const card = await app.cards.create(alice, cardInput());
      const account = await app.cards.create(alice, cardInput({ kind: 'account', statementDay: 5, postingDays: 3, rules: [cashRule({})] }));
      expect(account).toMatchObject({ statementDay: 31, postingDays: 0 });
      const spend = (paymentToolId: string, cardId: string | null) =>
        app.transactions.save(alice, purchase({ paymentToolId, cardId }));
      const quoted = async (paymentToolId: string) =>
        (await app.transactions.compareCards(alice, purchase({ id: 'new', paymentToolId }))).map(({ cardId }) => cardId).sort();

      expect(await spend('ipass-money', account.id)).toMatchObject({ reward: 50 });
      expect(await spend('ipass-money', null)).toMatchObject({ reward: 0, paymentName: 'iPASS MONEY · 帳戶或餘額' });
      await expect(spend('apple-pay', account.id)).rejects.toMatchObject({ code: 'invalid' });
      await expect(spend('apple-pay', null)).rejects.toMatchObject({ code: 'invalid' });
      await expect(spend('line-pay-money', card.id)).rejects.toMatchObject({ code: 'invalid' });
      await spend('ipass-money', account.id);
      const [entry] = await app.transactions.listLedger(alice, purchase().ledgerIds[0]);
      const { bankCode, bankName, name } = account;
      expect(entry.card).toEqual({ bankCode, bankName, name });
      expect(await quoted('ipass-money')).toEqual([card.id, account.id].sort());
      expect(await quoted('apple-pay')).toEqual([card.id]);
      expect(await quoted('line-pay-money')).toEqual([account.id]);
    });

    it('settles rounding over the whole statement when an earlier purchase changes', async () => {
      const card = await app.cards.create(alice, cardInput({ rounding: 'floor-statement', statementDay: 10, rules: [cashRule({ rate: 1 })] }));
      const spend = (id: string, date: string, amount: number) =>
        app.transactions.save(alice, purchase({ id, date, amount, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('a', '2026-10-11', 150);
      await spend('b', '2026-10-12', 150);
      await spend('next', '2026-11-11', 150);
      expect(await rewards()).toEqual({ a: 1, b: 2, next: 1 });
      await spend('a', '2026-10-11', 100);
      expect(await rewards()).toEqual({ a: 1, b: 1, next: 1 });
    });

    it('closes a ledger period early and reopens it', async () => {
      const ledger = await app.ledgers.create(alice, { name: '家庭', shared: false, statementDay: 20 });
      expect((await app.ledgers.close(alice, ledger.id, '2026-12-18')).closings).toEqual(['2026-12-18']);
      expect((await app.ledgers.close(alice, ledger.id, '2026-12-19')).closings).toEqual(['2026-12-19']);
      await app.ledgers.update(alice, ledger.id, { name: '家', shared: false, statementDay: 20 });
      expect((await app.ledgers.list(alice)).find(({ id }) => id === ledger.id)?.closings).toEqual(['2026-12-19']);
      expect((await app.ledgers.reopen(alice, ledger.id, '2026-12-19')).closings).toEqual([]);
      await app.ledgers.close(alice, ledger.id, '2026-12-18');
      expect((await app.ledgers.update(alice, ledger.id, { name: '家', shared: false, statementDay: 5 })).closings).toEqual([]);
      await expect(app.ledgers.close(bob, ledger.id, '2026-12-18')).rejects.toMatchObject({ code: 'not-found' });
    });

    it('counts statement periods by the posting date', async () => {
      const spendTarget = { amount: 2000, period: 'statement' } as const;
      const card = await app.cards.create(alice, cardInput({ statementDay: 10, postingDays: 3, rules: [cashRule({ spendTarget })] }));
      const spend = (id: string, date: string, postedOn?: string | null) =>
        app.transactions.save(alice, purchase({ id, date, postedOn, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('early', '2026-10-08');
      await spend('late', '2026-10-15');
      expect(await rewards()).toEqual({ early: 50, late: 50 });
      await spend('early', '2026-10-08', '2026-10-09');
      expect(await rewards()).toEqual({ early: 0, late: 0 });
      await spend('early', '2026-10-08');
      expect(await app.transactions.get(alice, 'early')).toMatchObject({ postedOn: '2026-10-09' });
      await spend('early', '2026-10-08', null);
      expect(await rewards()).toEqual({ early: 50, late: 50 });
      await spend('early', '2026-10-08', '2026-10-09');
      await spend('early', '2026-10-12');
      expect(await app.transactions.get(alice, 'early')).toMatchObject({ postedOn: null });
      await expect(spend('early', '2026-10-08', '2026-10-07')).rejects.toMatchObject({ code: 'invalid' });
    });

    it('reports cap usage per period and only to the card owner', async () => {
      const rule: RewardRule = { id: 'bonus', name: '加碼', rate: 5, stackGroup: 'bonus', match: {}, unit: 'cash', unitValue: 1, capId: 'cap' };
      const card = await app.cards.create(alice, cardInput({ rules: [rule], caps: [{ id: 'cap', limit: 80, basis: 'reward', period: 'month' }] }));
      const spend = (id: string, date: string) =>
        app.transactions.save(alice, purchase({ id, date, cardId: card.id, paymentToolId: 'line-pay' }));
      await spend('a', '2026-10-05');
      await spend('b', '2026-10-06');
      await spend('c', '2026-11-01');
      expect(await app.transactions.capUsage(alice, card.id, '2026-10-31')).toEqual({ cap: 80 });
      expect(await app.transactions.capUsage(alice, card.id, '2026-11-30')).toEqual({ cap: 50 });
      await app.transactions.delete(alice, 'a');
      expect(await app.transactions.capUsage(alice, card.id, '2026-10-31')).toEqual({ cap: 50 });
      await expect(app.transactions.capUsage(bob, card.id, '2026-10-31')).rejects.toMatchObject({ code: 'not-found' });
    });

    it('records cash without any channel on a fresh account', async () => {
      await expect(app.transactions.save(alice, purchase())).resolves.toMatchObject({ net: 1000, reward: 0 });
    });

    it('stores exactly what the comparison promised, including used caps', async () => {
      const card = await app.cards.create(
        alice,
        cardInput({
          rules: [{ id: 'r', name: '加碼', rate: 5, stackGroup: 'bonus', capId: 'cap', match: {}, unit: 'cash', unitValue: 1 }],
          caps: [{ id: 'cap', limit: 70, basis: 'reward', period: 'month' }],
        }),
      );
      const onCard = { cardId: card.id, paymentToolId: 'line-pay' };
      await app.transactions.save(alice, purchase({ id: 'first', ...onCard }));
      const second = purchase({ id: 'second', ...onCard });
      const other = await app.cards.create(alice, cardInput({ rules: [cashRule({ rate: 3 })] }));
      const quotes = await app.transactions.compareCards(alice, second);
      expect(new Map(quotes.map((quote) => [quote.cardId, quote.net]))).toEqual(new Map([[card.id, 980], [other.id, 970]]));
      expect(await app.transactions.compareCards(alice, { ...second, paymentToolId: 'cash' })).toEqual([]);
      expect(await app.transactions.compareCards(bob, { ...second, id: 'bob' })).toEqual([]);
      expect((await app.transactions.save(alice, second)).reward).toBe(20);

      await app.transactions.delete(alice, 'first');
      const [entry] = await app.transactions.listLedger(alice, personalLedgerId(alice));
      expect(entry).toMatchObject({ id: 'second', reward: 50 });
    });

    it('is idempotent and supports moving a purchase between ledgers', async () => {
      const other = await app.ledgers.create(alice, { name: '旅行', shared: false, statementDay: null });
      await app.transactions.save(alice, purchase());
      await app.transactions.save(alice, purchase());
      expect(await app.transactions.listLedger(alice, personalLedgerId(alice))).toHaveLength(1);
      await app.transactions.save(alice, purchase({ ledgerIds: [other.id] }));
      expect(await app.transactions.listLedger(alice, personalLedgerId(alice))).toEqual([]);
      expect(await app.transactions.listLedger(alice, other.id)).toHaveLength(1);
    });

    it('hides rewards on ledgers that ignore them without affecting card usage', async () => {
      const cap = { id: 'cap', limit: 100, basis: 'reward' as const, period: 'month' as const };
      const spendTarget = { amount: 1000, period: 'month' as const };
      const card = await app.cards.create(alice, cardInput({ caps: [cap], rules: [cashRule({ rate: 5, capId: 'cap', spendTarget })] }));
      const ignored = await app.ledgers.create(alice, { name: '報帳', shared: false, statementDay: null, ignoreRewards: true });
      await app.transactions.save(
        alice,
        purchase({ cardId: card.id, paymentToolId: 'physical-card', overseas: true, ledgerIds: [personalLedgerId(alice), ignored.id] }),
      );

      expect(await app.transactions.listLedger(alice, personalLedgerId(alice))).toMatchObject([{ amount: 1000, fee: 15, reward: 50, net: 965 }]);
      expect(await app.transactions.listLedger(alice, ignored.id)).toMatchObject([{ amount: 1000, fee: 15, reward: 0, net: 1015 }]);
      expect(await app.transactions.capUsage(alice, card.id, '2026-10-05')).toEqual({ cap: 50 });
      expect(await app.transactions.targetProgress(alice, card.id, '2026-10-05')).toEqual({ r: { amount: 1000, count: 1 } });

      expect((await app.ledgers.update(alice, ignored.id, { name: '公司報帳', shared: false, statementDay: null })).ignoreRewards).toBe(true);
      await app.ledgers.update(alice, ignored.id, { name: '公司報帳', shared: false, statementDay: null, ignoreRewards: false });
      expect(await app.transactions.listLedger(alice, ignored.id)).toMatchObject([{ amount: 1000, fee: 15, reward: 50, net: 965 }]);

      const otherCard = await app.cards.create(alice, cardInput({ name: '其他卡', rules: [cashRule({ rate: 2 })] }));
      const multiRuleCard = await app.cards.create(
        alice,
        cardInput({
          name: '雙規則卡',
          rules: [
            cashRule({ id: 'base', name: '基本', rate: 1, stackGroup: 'base' }),
            cashRule({ id: 'bonus', name: '加碼', rate: 4, stackGroup: 'bonus' }),
          ],
        }),
      );
      await app.transactions.save(alice, purchase({ id: 'tx-other', cardId: otherCard.id, paymentToolId: 'physical-card', ledgerIds: [ignored.id] }));
      await app.transactions.save(alice, purchase({ id: 'tx-multi', cardId: multiRuleCard.id, paymentToolId: 'physical-card', ledgerIds: [ignored.id] }));
      await app.ledgers.update(alice, ignored.id, {
        name: '公司報帳',
        shared: false,
        statementDay: null,
        ignoredRules: [`${card.id}:*`, `${card.id}:*`, `${multiRuleCard.id}:bonus`],
      });
      const entries = await app.transactions.listLedger(alice, ignored.id);
      expect(entries.find((item) => item.id === 'tx')).toMatchObject({ amount: 1000, fee: 15, reward: 0, net: 1015 });
      expect(entries.find((item) => item.id === 'tx-other')).toMatchObject({ amount: 1000, fee: 0, reward: 20, net: 980 });
      expect(entries.find((item) => item.id === 'tx-multi')).toMatchObject({ amount: 1000, fee: 0, reward: 10, net: 990 });
      expect((await app.ledgers.update(alice, ignored.id, { name: '家庭', shared: false, statementDay: null })).ignoredRules).toEqual([
        `${card.id}:*`,
        `${multiRuleCard.id}:bonus`,
      ]);

      const unusedCard = await app.cards.create(alice, cardInput({ name: '未使用卡' }));
      await app.ledgers.update(alice, ignored.id, {
        name: '家庭',
        shared: false,
        statementDay: null,
        ignoredRules: [`${card.id}:*`, `${unusedCard.id}:*`, `${unusedCard.id}:r1`],
      });
      await app.cards.delete(alice, unusedCard.id);
      expect((await app.ledgers.list(alice)).find((item) => item.id === ignored.id)?.ignoredRules).toEqual([`${card.id}:*`]);
    });

    it("rejects other people's cards, transactions and ledgers", async () => {
      const card = await app.cards.create(alice, cardInput());
      await app.transactions.save(alice, purchase());
      const ledgerIds = [personalLedgerId(bob)];
      await expect(
        app.transactions.save(bob, purchase({ id: 'x', cardId: card.id, paymentToolId: 'line-pay', ledgerIds })),
      ).rejects.toMatchObject({ code: 'not-found' });
      await expect(app.transactions.save(bob, purchase({ ledgerIds }))).rejects.toMatchObject({ code: 'not-found' });
      await expect(app.transactions.delete(bob, 'tx')).rejects.toMatchObject({ code: 'not-found' });
      await expect(app.transactions.listLedger(bob, personalLedgerId(alice))).rejects.toMatchObject({
        code: 'not-found',
      });
    });
  });

  it('suggests a purchase the user records at this time every day', async () => {
    const [{ id: categoryId }] = await app.channels.listCategories(alice);
    const channel = await app.channels.save(alice, { name: '街角超商', categoryId });
    for (const date of ['2026-09-30', '2026-10-01', '2026-10-02']) {
      const id = `habit-${date}`;
      await app.transactions.save(alice, purchase({ id, date, amount: 45, channelId: channel.id }));
      const saved = (await store.transactions.get(id))!;
      const createdAt = `${date}T00:10:00.000Z`;
      await store.commit([{ type: 'save', collection: 'transactions', entity: { ...saved, createdAt } }]);
    }
    expect(await app.transactions.suggest(alice)).toMatchObject([{ channelId: channel.id, amount: 45, days: 3 }]);
    expect(await app.transactions.suggest(bob)).toEqual([]);
    await app.channels.delete(alice, channel.id);
    expect(await app.transactions.suggest(alice)).toEqual([]);
  });

  describe('shared ledgers', () => {
    it('shows members the entry without private card or ledger details', async () => {
      const ledger = await shareLedger();
      const card = await app.cards.create(alice, cardInput({ note: 'secret' }));
      await app.transactions.save(
        alice,
        purchase({ cardId: card.id, paymentToolId: 'line-pay', ledgerIds: [ledger.id, personalLedgerId(alice)] }),
      );
      const [entry] = await app.transactions.listLedger(bob, ledger.id);
      expect(Object.keys(entry).sort()).toEqual(
        ['amount', 'card', 'categoryId', 'channelName', 'date', 'fee', 'id', 'net', 'note', 'paymentName', 'reward', 'userId'].sort(),
      );
      expect(Object.keys(entry.card!).sort()).toEqual(['bankCode', 'bankName', 'name']);
    });

    it('lets viewers read but not write or manage', async () => {
      const ledger = await shareLedger('viewer');
      const forbidden = { code: 'forbidden' };
      await expect(app.transactions.listLedger(bob, ledger.id)).resolves.toEqual([]);
      await expect(app.transactions.save(bob, purchase({ ledgerIds: [ledger.id] }))).rejects.toMatchObject(forbidden);
      await expect(app.ledgers.delete(bob, ledger.id)).rejects.toMatchObject(forbidden);
      await expect(app.ledgers.changeRole(bob, ledger.id, bob, 'editor')).rejects.toMatchObject(forbidden);
      expect((await app.ledgers.list(bob)).find((item) => item.id === ledger.id)?.inviteCode).toBeNull();
    });

    it('invalidates the old invite after rotation', async () => {
      const ledger = await app.ledgers.create(alice, { name: '家庭', shared: true, statementDay: null });
      await app.ledgers.rotateInvite(alice, ledger.id);
      await expect(app.ledgers.join(bob, ledger.inviteCode!)).rejects.toMatchObject({ code: 'not-found' });
    });

    it('requires a transfer before the owner leaves', async () => {
      const ledger = await shareLedger();
      await expect(app.ledgers.removeMember(alice, ledger.id, alice)).rejects.toMatchObject({ code: 'invalid' });
      await app.ledgers.transferOwnership(alice, ledger.id, bob);
      await app.ledgers.removeMember(alice, ledger.id, alice);
      expect(await app.ledgers.members(bob, ledger.id)).toMatchObject([{ userId: bob, role: 'owner' }]);
    });

    it("moves otherwise orphaned purchases to their author's personal ledger on delete", async () => {
      const ledger = await shareLedger();
      await app.transactions.save(bob, purchase({ ledgerIds: [ledger.id] }));
      await app.ledgers.delete(alice, ledger.id);
      expect(await app.transactions.listLedger(bob, personalLedgerId(bob))).toHaveLength(1);
      expect(await app.ledgers.list(bob)).toHaveLength(1);
    });

    it('keeps a demoted member from rejoining with the old invitation', async () => {
      const { id, inviteCode } = await app.ledgers.create(alice, { name: '家', shared: true, statementDay: null });
      await app.ledgers.join(bob, inviteCode!);
      await app.ledgers.changeRole(alice, id, bob, 'viewer');
      await app.ledgers.removeMember(bob, id, bob);
      await expect(app.ledgers.join(bob, inviteCode!)).rejects.toMatchObject({ code: 'not-found' });
    });

    it('replaces the invite code when a member is removed', async () => {
      const ledger = await shareLedger('viewer');
      expect((await app.ledgers.members(bob, ledger.id)).every((member) => member.email === null)).toBe(true);
      await app.ledgers.removeMember(alice, ledger.id, bob);
      await expect(app.ledgers.join(bob, ledger.inviteCode!)).rejects.toMatchObject({ code: 'not-found' });
    });

    it("lets the owner drop a member's purchase without deleting it", async () => {
      const ledger = await shareLedger();
      await app.transactions.save(bob, purchase({ ledgerIds: [ledger.id] }));
      await expect(app.transactions.removeFromLedger(bob, ledger.id, 'tx')).rejects.toMatchObject({ code: 'forbidden' });
      await app.transactions.removeFromLedger(alice, ledger.id, 'tx');
      expect(await app.transactions.listLedger(alice, ledger.id)).toEqual([]);
      expect(await app.transactions.listLedger(bob, personalLedgerId(bob))).toHaveLength(1);
    });

    it('waits for the invited person before sharing anything', async () => {
      const ledger = await app.ledgers.create(alice, { name: '家庭', shared: true, statementDay: null });
      const list = await app.ledgers.addMember(alice, ledger.id, { email: 'bob@example.com', role: 'viewer' });
      expect(list.find((member) => member.userId === bob)).toMatchObject({ accepted: false, name: 'bob@example.com', photoUrl: null });
      expect((await app.ledgers.list(bob)).map((item) => item.id)).not.toContain(ledger.id);
      await expect(app.transactions.listLedger(bob, ledger.id)).rejects.toMatchObject({ code: 'not-found' });
      await expect(app.ledgers.transferOwnership(alice, ledger.id, bob)).rejects.toMatchObject({ code: 'invalid' });

      expect(await app.ledgers.invitations(bob)).toMatchObject([{ ledgerId: ledger.id, ledgerName: '家庭', role: 'viewer' }]);
      await app.ledgers.answerInvitation(bob, ledger.id, true);
      expect(await app.ledgers.invitations(bob)).toEqual([]);
      expect((await app.ledgers.list(bob)).find((item) => item.id === ledger.id)?.role).toBe('viewer');
      await app.ledgers.answerInvitation(bob, ledger.id, false);
      expect((await app.ledgers.list(bob)).map((item) => item.id)).toContain(ledger.id);
    });

    it('forgets a declined invitation', async () => {
      const ledger = await app.ledgers.create(alice, { name: '家庭', shared: true, statementDay: null });
      await app.ledgers.addMember(alice, ledger.id, { email: 'bob@example.com', role: 'editor' });
      await app.ledgers.answerInvitation(bob, ledger.id, false);
      expect(await app.ledgers.members(alice, ledger.id)).toHaveLength(1);
      await expect(app.ledgers.answerInvitation(bob, ledger.id, true)).rejects.toMatchObject({ code: 'not-found' });
    });

    it('leaves entries of a former ledger alone when rewards are recalculated', async () => {
      const ledger = await shareLedger();
      const rule: RewardRule = { id: 'r', name: '加碼', rate: 1, unit: 'cash', unitValue: 1, stackGroup: 'bonus', match: {} };
      const card = await app.cards.create(bob, cardInput({ rules: [rule] }));
      const entry = purchase({ cardId: card.id, paymentToolId: 'line-pay' });
      await app.transactions.save(bob, { ...entry, ledgerIds: [ledger.id] });
      await app.transactions.save(bob, { ...entry, id: 'own', ledgerIds: [personalLedgerId(bob)] });
      await app.ledgers.removeMember(alice, ledger.id, bob);
      await app.cards.update(bob, card.id, cardInput({ rules: [{ ...rule, rate: 50 }] }));
      expect(await app.transactions.recalculate(bob, card.id, '2026-01-01')).toBe(1);
      expect(await app.transactions.listLedger(alice, ledger.id)).toMatchObject([{ reward: 10 }]);
      expect(await app.transactions.listLedger(bob, personalLedgerId(bob))).toMatchObject([{ reward: 500 }]);
    });

    it.each(['demoted', 'removed'])('keeps a %s member from changing earlier entries', async (reason) => {
      const ledger = await shareLedger();
      const entry = purchase({ ledgerIds: [ledger.id, personalLedgerId(bob)] });
      await app.transactions.save(bob, entry);
      if (reason === 'demoted') await app.ledgers.changeRole(alice, ledger.id, bob, 'viewer');
      else await app.ledgers.removeMember(alice, ledger.id, bob);
      const forbidden = { code: 'forbidden' };
      await expect(app.transactions.save(bob, { ...entry, amount: 1 })).rejects.toMatchObject(forbidden);
      await expect(app.transactions.save(bob, { ...entry, ledgerIds: [personalLedgerId(bob)] })).rejects.toMatchObject(forbidden);
      await expect(app.transactions.delete(bob, entry.id)).rejects.toMatchObject(forbidden);
      expect(await app.transactions.listLedger(alice, ledger.id)).toMatchObject([{ amount: 1000 }]);
    });

    it('links an invited email to its Google account on first sign-in', async () => {
      const ledger = await shareLedger();
      await app.ledgers.addMember(alice, ledger.id, { email: 'Carol@example.com', role: 'viewer' });
      const carol = await signIn('carol');
      expect((await app.ledgers.invitations(carol)).map((item) => item.ledgerId)).toEqual([ledger.id]);
    });
  });

  it('never widens a channel rule when its channel is deleted', async () => {
    const store = await app.channels.save(alice, { name: 'A 店', categoryId: 'shopping' });
    const match = { channelIds: [store.id] };
    const card = await app.cards.create(
      alice,
      cardInput({ rules: [{ id: 'r', name: 'A 店', rate: 10, stackGroup: 'bonus', match, unit: 'cash', unitValue: 1 }] }),
    );
    await app.channels.delete(alice, store.id);
    const quotes = await app.transactions.compareCards(alice, purchase({ paymentToolId: 'line-pay' }));
    expect(quotes).toMatchObject([{ cardId: card.id, lines: [] }]);
  });

  describe('nested categories', () => {
    const category = { name: '飲料', icon: 'tag', color: 'stone' };
    const ruleFor = (match: object) =>
      cardInput({ rules: [{ id: 'r', name: '加碼', rate: 10, stackGroup: 'bonus', match, unit: 'cash', unitValue: 1 }] });

    it('applies a rule for the parent to its subcategories, but not the other way round', async () => {
      const drinks = await app.channels.saveCategory(alice, { ...category, parentId: 'dining' });
      const cafe = await app.channels.save(alice, { name: '咖啡店', categoryId: drinks.id });
      const diner = await app.channels.save(alice, { name: '餐廳', categoryId: 'dining' });
      const parent = await app.cards.create(alice, ruleFor({ categoryIds: ['dining'] }));
      const child = await app.cards.create(alice, ruleFor({ categoryIds: [drinks.id] }));
      const excluded = await app.cards.create(alice, ruleFor({ excludedCategoryIds: ['dining'] }));
      const rewarded = async (channelId: string) => {
        const quotes = await app.transactions.compareCards(alice, purchase({ paymentToolId: 'line-pay', channelId }));
        return quotes.filter(({ lines }) => lines.length).map(({ cardId }) => cardId).sort();
      };
      expect(await rewarded(cafe.id)).toEqual([parent.id, child.id].sort());
      expect(await rewarded(diner.id)).toEqual([parent.id]);

      const input = purchase({ paymentToolId: 'line-pay', channelId: cafe.id });
      expect(await app.transactions.save(alice, { ...input, cardId: parent.id })).toMatchObject({ reward: 100 });
      expect(await app.transactions.save(alice, { ...input, cardId: excluded.id })).toMatchObject({ reward: 0 });
      expect((await app.cards.list(alice)).find(({ id }) => id === parent.id)?.rules[0].match.categoryIds).toEqual(['dining']);
    });

    it('allows two levels and keeps the contents when a category is deleted', async () => {
      const save = app.channels.saveCategory;
      const drinks = await save(alice, { ...category, parentId: 'dining' });
      const channel = await app.channels.save(alice, { name: '咖啡店', categoryId: drinks.id, region: 'overseas' });
      await expect(save(alice, { ...category, parentId: drinks.id })).rejects.toMatchObject({ code: 'invalid' });
      await expect(save(bob, { ...category, parentId: drinks.id })).rejects.toMatchObject({ code: 'not-found' });
      expect(await save(alice, { ...category, id: drinks.id, name: '手搖' })).toMatchObject({ parentId: 'dining' });
      expect(await app.channels.save(alice, { id: channel.id, name: '咖啡', categoryId: drinks.id })).toMatchObject({ region: 'overseas' });
      await app.channels.deleteCategory(alice, drinks.id);
      expect(await app.channels.list(alice)).toMatchObject([{ categoryId: 'dining' }]);

      const pets = await save(alice, { ...category, name: '寵物' });
      const food = await save(alice, { ...category, name: '飼料', parentId: pets.id });
      await expect(save(alice, { ...category, id: pets.id, parentId: pets.id })).rejects.toMatchObject({ code: 'invalid' });
      await expect(save(alice, { ...category, id: pets.id, parentId: 'dining' })).rejects.toMatchObject({ code: 'invalid' });
      await app.channels.deleteCategory(alice, pets.id);
      expect((await app.channels.listCategories(alice)).find(({ id }) => id === food.id)?.parentId).toBeNull();
    });
  });

  it('keeps cards that are not owned out of new entries', async () => {
    const card = await app.cards.create(alice, cardInput({ owned: false }));
    const input = purchase({ cardId: card.id, paymentToolId: 'line-pay' });
    expect(await app.transactions.compareCards(alice, input)).toEqual([]);
    await expect(app.transactions.save(alice, input)).rejects.toMatchObject({ code: 'invalid' });

    await app.cards.update(alice, card.id, cardInput());
    await app.transactions.save(alice, input);
    await app.cards.update(alice, card.id, cardInput({ owned: false }));
    expect(await app.transactions.save(alice, { ...input, amount: 200 })).toMatchObject({ amount: 200 });
  });

  it('archives used cards and deletes unused ones', async () => {
    const used = await app.cards.create(alice, cardInput());
    const unused = await app.cards.create(alice, cardInput());
    await app.transactions.save(alice, purchase({ cardId: used.id, paymentToolId: 'line-pay' }));
    await app.cards.delete(alice, used.id);
    await app.cards.delete(alice, unused.id);
    expect(await app.cards.list(alice)).toEqual([]);
    expect((await store.cards.get(used.id))?.archived).toBe(true);
    expect(await store.cards.get(unused.id)).toBeNull();
  });

  it('rejects unverified Google emails', async () => {
    const identity = { subject: 'x', email: 'alice@example.com', emailVerified: false, name: 'x', photoUrl: null };
    await expect(app.users.signIn(identity)).rejects.toMatchObject({ code: 'forbidden' });
  });
});
