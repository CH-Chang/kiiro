import { addDays, periodKey, periodRange, todayInTaipei, type IsoDate } from '../domain/calendar.js';
import { includeSubcategories } from '../domain/categories.js';
import { ignoredCardKey, ignoredRuleKey, membershipId, postingId, type Card, type Posting, type Transaction } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { habitWindow, suggestPurchases, type PurchaseSuggestion } from '../domain/habits.js';
import { paymentTools, sourcesOf } from '../domain/presets.js';
import {
  calculateRewards,
  postingDate,
  capUsageOn,
  targetProgressOn,
  trackRewards,
  trackSpend,
  type Purchase,
  type RewardLine,
  type RewardUsage,
} from '../domain/rewards.js';
import { optionalText, requireAmount, requireDate } from '../domain/validation.js';
import { remove, save, type Change } from '../ports/store.js';
import { personalLedgerId, requireLedger, requireOwned, requireRole, type Dependencies } from './context.js';

export interface TransactionInput {
  id: string;
  cardId: string | null;
  paymentToolId: string;
  channelId: string | null;
  amount: number;
  overseas: boolean;
  date: IsoDate;
  postedOn?: IsoDate | null;
  note: string;
  ledgerIds: string[];
}

export interface LedgerEntry {
  id: string;
  userId: string;
  date: IsoDate;
  amount: number;
  fee: number;
  reward: number;
  net: number;
  channelName: string;
  categoryId: string | null;
  paymentName: string;
  note: string;
  card?: Pick<Card, 'bankCode' | 'bankName' | 'name'>;
}

export interface TargetProgress {
  amount: number;
  count: number;
}

export interface RewardQuote {
  cardId: string;
  lines: RewardLine[];
  fee: number;
  net: number;
}

const chronological = (a: Transaction, b: Transaction) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

const toCents = (value: number) => Math.round(value * 100) / 100;

const rewardTotal = ({ cardId, rewards }: Transaction, ignored?: ReadonlySet<string>) => {
  if (!cardId || !ignored?.size) {
    return toCents(rewards.reduce((sum, line) => sum + line.amount, 0));
  }
  if (ignored.has(ignoredCardKey(cardId))) return 0;
  return toCents(
    rewards
      .filter(({ ruleId }) => !ignored.has(ignoredRuleKey(cardId, ruleId)))
      .reduce((sum, line) => sum + line.amount, 0),
  );
};

const toEntry = (transaction: Transaction, ignoreRewards = false, ignored?: ReadonlySet<string>): LedgerEntry => {
  const reward = ignoreRewards ? 0 : rewardTotal(transaction, ignored);
  return {
    id: transaction.id,
    userId: transaction.userId,
    date: transaction.date,
    amount: transaction.amount,
    reward,
    fee: transaction.fee,
    net: toCents(transaction.amount + transaction.fee - reward),
    channelName: transaction.channelName,
    categoryId: transaction.categoryId,
    paymentName: transaction.paymentName,
    note: transaction.note,
  };
};

const overseasFee = (card: Card, amount: number) => Math.round((amount * card.overseasFeeRate) / 100);

const toPurchase = (transaction: Transaction): Purchase => ({
  amount: transaction.amount,
  date: transaction.date,
  postedOn: transaction.postedOn,
  overseas: transaction.overseas,
  paymentToolId: transaction.paymentToolId,
  channelId: transaction.channelId ?? undefined,
  categoryId: transaction.categoryId ?? undefined,
});

const roundsStatement = (card: Card) => card.rounding.endsWith('-statement');

const isCumulative = (card: Card) => roundsStatement(card) || card.caps.length > 0 || card.rules.some((rule) => rule.spendTarget);

const replayStart = (card: Card, date: IsoDate) =>
  card.rules.reduce((start, { spendTarget, startDate = date, endDate = date }) => {
    if (!spendTarget) return start;
    if (spendTarget.period === 'campaign') return endDate >= date && startDate < start ? startDate : start;
    const statementDay = spendTarget.period === 'month' ? null : card.statementDay;
    const { from } = periodRange(periodKey(date, statementDay), statementDay);
    return from < start ? from : start;
  }, date);

const usageOf = (card: Card, transactions: Transaction[], before: (item: Transaction) => boolean) => {
  const usage: RewardUsage = new Map();
  for (const transaction of transactions) {
    trackSpend(usage, card, toPurchase(transaction));
    if (before(transaction)) trackRewards(usage, transaction.rewards);
  }
  return usage;
};

const affectedBy = (card: Card, changedOn: IsoDate) => {
  const from = replayStart(card, changedOn);
  const followsStatement =
    roundsStatement(card) ||
    card.caps.some((cap) => cap.period === 'statement') ||
    card.rules.some(({ spendTarget, requirement }) => [spendTarget?.period, requirement?.period].includes('statement'));
  if (!followsStatement) return (item: Transaction) => item.date >= from;
  const statementStart = periodRange(periodKey(changedOn, card.statementDay), card.statementDay).from;
  return (item: Transaction) => item.date >= from || postingDate(card, item) >= statementStart;
};

type IsAffected = (item: Transaction) => boolean;

function replay(card: Card, transactions: Transaction[], isAffected: IsAffected, locked: Set<string>, added?: Transaction) {
  const items = added ? [...transactions, added] : transactions;
  const usage = usageOf(card, items, (item) => !isAffected(item));
  return items
    .filter(isAffected)
    .sort(chronological)
    .flatMap((transaction) => {
      const purchase = toPurchase(transaction);
      trackSpend(usage, card, purchase, -1);
      const rewards = locked.has(transaction.id) ? transaction.rewards : calculateRewards(card, purchase, usage);
      trackSpend(usage, card, purchase);
      trackRewards(usage, rewards);
      const unchanged = transaction !== added && JSON.stringify(rewards) === JSON.stringify(transaction.rewards);
      return unchanged ? [] : save('transactions', { ...transaction, rewards });
    });
}

export function createTransactionUsecases({ store, now }: Dependencies) {
  const findTool = async (userId: string, id: string, current: Transaction | null) => {
    const preset = paymentTools.find((item) => item.id === id);
    if (preset) return preset;
    const tool = await store.paymentTools.get(id);
    if (tool || current?.paymentToolId !== id) return requireOwned(tool, userId, '付款方式');
    return { id, name: current.paymentName.split(' · ')[0], needsCard: current.cardId !== null };
  };

  const findChannel = async (userId: string, id: string | null, current: Transaction | null) => {
    if (!id) return { channelId: null, categoryId: null, channelName: '未分類' };
    const channel = await store.channels.get(id);
    if (!channel && current?.channelId === id) {
      const { channelId, categoryId, channelName } = current;
      return { channelId, categoryId, channelName };
    }
    const { categoryId, name } = requireOwned(channel, userId, '通路');
    return { channelId: id, categoryId, channelName: name };
  };

  const build = async (
    userId: string,
    input: Omit<TransactionInput, 'ledgerIds'>,
    current: Transaction | null,
  ): Promise<{ transaction: Transaction; card: Card | null }> => {
    const tool = await findTool(userId, input.paymentToolId, current);
    const sources = sourcesOf(tool);
    const usesBalance = sources.includes('account');
    if (sources.length && !usesBalance && !input.cardId) throw new DomainError('invalid', `${tool.name}需要選擇信用卡`);

    const card = sources.length && input.cardId ? requireOwned(await store.cards.get(input.cardId), userId, '卡片') : null;
    if (card && !sources.includes(card.kind)) {
      throw new DomainError('invalid', `${tool.name}不能使用${card.kind === 'account' ? '帳戶' : '信用卡'}付款`);
    }
    if (card && current?.cardId !== card.id) {
      if (card.archived) throw new DomainError('invalid', '此卡片已移除');
      if (!card.owned) throw new DomainError('invalid', '請先把這張卡加入我的卡片');
    }
    const channel = await findChannel(userId, input.channelId, current);

    const amount = requireAmount(input.amount);
    const overseas = Boolean(card && input.overseas);
    const date = requireDate(input.date);
    const kept = current?.postedOn && current.postedOn >= date ? current.postedOn : null;
    const posted = input.postedOn === undefined ? kept : input.postedOn;
    const postedOn = card && posted ? requireDate(posted, '入帳日') : null;
    if (postedOn && postedOn < date) throw new DomainError('invalid', '入帳日不可早於消費日');
    return {
      card,
      transaction: {
        id: input.id,
        userId,
        cardId: card?.id ?? null,
        paymentToolId: tool.id,
        ...channel,
        paymentName: card ? `${tool.name} · ${card.bankName} ${card.name}` : usesBalance ? `${tool.name} · 帳戶或餘額` : tool.name,
        amount,
        overseas,
        fee: overseas ? overseasFee(card!, amount) : 0,
        date,
        postedOn,
        note: optionalText(input.note, '備註', 200),
        rewards: [],
        createdAt: current?.createdAt ?? now().toISOString(),
      },
    };
  };

  const lockedIn = async (userId: string, postings: Posting[]) => {
    const ids = [...new Set(postings.map(({ ledgerId }) => membershipId(ledgerId, userId)))];
    const memberships = ids.length ? await store.memberships.find({ where: { id: ids, accepted: true } }) : [];
    const editable = new Set(memberships.filter(({ role }) => role !== 'viewer').map(({ ledgerId }) => ledgerId));
    return new Set(postings.filter(({ ledgerId }) => !editable.has(ledgerId)).map(({ transactionId }) => transactionId));
  };

  const requireEditable = async (userId: string, postings: Posting[]) => {
    if ((await lockedIn(userId, postings)).size) {
      throw new DomainError('forbidden', '這筆帳記在你沒有編輯權限的共用帳本,無法修改或刪除');
    }
  };

  const resolveCategories = async (userId: string, cards: Card[]) => {
    const usesCategories = cards.some((card) =>
      card.rules.some(({ match }) => match.categoryIds?.length || match.excludedCategoryIds?.length),
    );
    if (!usesCategories) return cards;
    const categories = await store.categories.find({ where: { userId } });
    return cards.map((card) => includeSubcategories(card, categories));
  };

  const othersOnCard = async (cardId: string, excludedId: string) =>
    (await store.transactions.find({ where: { cardId } })).filter((item) => item.id !== excludedId);

  const replayFrom = async (card: Card, transactions: Transaction[], from: IsoDate, added?: Transaction) => {
    const isAffected = affectedBy(card, from);
    const transactionId = transactions.filter(isAffected).map((item) => item.id);
    const postings = transactionId.length ? await store.postings.find({ where: { transactionId } }) : [];
    const [[resolved], locked] = await Promise.all([resolveCategories(card.userId, [card]), lockedIn(card.userId, postings)]);
    return replay(resolved, transactions, isAffected, locked, added);
  };

  const recalculate = async (card: Card, excludedId: string, from: IsoDate, added?: Transaction) => {
    if (!isCumulative(card)) {
      if (!added) return [];
      const [resolved] = await resolveCategories(card.userId, [card]);
      return [save('transactions', { ...added, rewards: calculateRewards(resolved, toPurchase(added), new Map()) })];
    }
    return replayFrom(card, await othersOnCard(card.id, excludedId), from, added);
  };

  const releaseCard = async (transaction: Transaction): Promise<Change[]> => {
    const card = transaction.cardId ? await store.cards.get(transaction.cardId) : null;
    return card ? recalculate(card, transaction.id, transaction.date) : [];
  };

  return {
    async compareCards(userId: string, input: Omit<TransactionInput, 'ledgerIds' | 'note' | 'cardId'>): Promise<RewardQuote[]> {
      const [existing, saved] = await Promise.all([
        store.transactions.get(input.id),
        store.cards.find({ where: { userId } }),
      ]);
      const current = existing && requireOwned(existing, userId, '交易');
      const sources = sourcesOf(await findTool(userId, input.paymentToolId, current));
      const cards = saved.filter(
        (card) => sources.includes(card.kind) && ((card.owned && !card.archived) || card.id === current?.cardId),
      );
      if (!cards.length) return [];

      const cardIds = cards.map((card) => card.id);
      const [{ transaction, card: accepted }, history, resolved] = await Promise.all([
        build(userId, { ...input, cardId: cardIds.find((id) => id === current?.cardId) ?? cardIds[0], note: '' }, current),
        store.transactions.find({ where: { cardId: cardIds } }),
        resolveCategories(userId, cards),
      ]);
      if (!accepted) return [];

      return resolved.map((card) => {
        const others = history.filter((item) => item.cardId === card.id && item.id !== transaction.id);
        const usage = usageOf(card, others, (item) => chronological(item, transaction) < 0);
        const rewards = calculateRewards(card, toPurchase(transaction), usage);
        const { fee, net } = toEntry({
          ...transaction,
          rewards,
          fee: transaction.overseas ? overseasFee(card, transaction.amount) : 0,
        });
        return { cardId: card.id, lines: rewards, fee, net };
      });
    },

    async save(userId: string, input: TransactionInput): Promise<LedgerEntry> {
      const existing = await store.transactions.get(input.id);
      const current = existing && requireOwned(existing, userId, '交易');
      const ledgerIds = [...new Set(input.ledgerIds)];
      if (!ledgerIds.length) throw new DomainError('invalid', '請至少選擇一個帳本');

      const postings = current ? await store.postings.find({ where: { transactionId: current.id } }) : [];
      await requireEditable(userId, postings);
      const posted = new Set(postings.map((posting) => posting.ledgerId));
      await Promise.all(
        ledgerIds
          .filter((ledgerId) => !posted.has(ledgerId))
          .map((ledgerId) => requireRole(store, userId, ledgerId, 'editor')),
      );

      const { transaction, card } = await build(userId, input, current);
      const changes: Change[] = [];
      if (current?.cardId && current.cardId !== card?.id) changes.push(...(await releaseCard(current)));
      if (card) {
        const from =
          current?.cardId === card.id && current.date < transaction.date ? current.date : transaction.date;
        changes.push(...(await recalculate(card, transaction.id, from, transaction)));
      } else {
        changes.push(save('transactions', transaction));
      }
      changes.push(
        ...postings
          .filter((posting) => !ledgerIds.includes(posting.ledgerId))
          .map((posting) => remove('postings', posting.id)),
        ...ledgerIds.map((ledgerId) =>
          save('postings', {
            id: postingId(ledgerId, transaction.id),
            ledgerId,
            transactionId: transaction.id,
            date: transaction.date,
          }),
        ),
      );
      await store.commit(changes);
      return toEntry((await store.transactions.get(transaction.id))!);
    },

    async delete(userId: string, transactionId: string): Promise<void> {
      const transaction = requireOwned(await store.transactions.get(transactionId), userId, '交易');
      const postings = await store.postings.find({ where: { transactionId } });
      await requireEditable(userId, postings);
      await store.commit([
        ...(await releaseCard(transaction)),
        ...postings.map((posting) => remove('postings', posting.id)),
        remove('transactions', transactionId),
      ]);
    },

    async suggest(userId: string): Promise<PurchaseSuggestion[]> {
      const at = now();
      const from = addDays(todayInTaipei(at), -habitWindow);
      const [history, channels, tools, cards] = await Promise.all([
        store.transactions.find({ where: { userId }, range: { field: 'date', from } }),
        store.channels.find({ where: { userId } }),
        store.paymentTools.find({ where: { userId } }),
        store.cards.find({ where: { userId, archived: false, owned: true } }),
      ]);
      const usable = new Set([...channels, ...tools, ...cards, ...paymentTools].map((item) => item.id));
      const isUsable = ({ channelId, paymentToolId, cardId }: Transaction) =>
        [channelId, paymentToolId, cardId].every((id) => id === null || usable.has(id));
      return suggestPurchases(history.filter(isUsable), at);
    },

    async capUsage(userId: string, cardId: string, date: IsoDate): Promise<Record<string, number>> {
      const card = requireOwned(await store.cards.get(cardId), userId, '卡片');
      requireDate(date);
      const usage: RewardUsage = new Map();
      for (const { rewards } of await store.transactions.find({ where: { cardId } })) trackRewards(usage, rewards);
      return Object.fromEntries(card.caps.map((cap) => [cap.id, capUsageOn(usage, cap, card, date)]));
    },

    async targetProgress(userId: string, cardId: string, date: IsoDate): Promise<Record<string, TargetProgress>> {
      const [card] = await resolveCategories(userId, [requireOwned(await store.cards.get(cardId), userId, '卡片')]);
      requireDate(date);
      const usage: RewardUsage = new Map();
      for (const transaction of await store.transactions.find({ where: { cardId } })) trackSpend(usage, card, toPurchase(transaction));
      return Object.fromEntries(
        card.rules.filter((rule) => rule.spendTarget).map((rule) => [rule.id, targetProgressOn(usage, rule, card, date)]),
      );
    },

    async recalculate(userId: string, cardId: string, from: IsoDate): Promise<number> {
      const card = requireOwned(await store.cards.get(cardId), userId, '卡片');
      const updated = await replayFrom(card, await store.transactions.find({ where: { cardId } }), requireDate(from));
      await store.commit(updated);
      return updated.length;
    },

    async removeFromLedger(userId: string, ledgerId: string, transactionId: string): Promise<void> {
      await requireRole(store, userId, ledgerId, 'owner');
      const [transaction, postings] = await Promise.all([
        store.transactions.get(transactionId),
        store.postings.find({ where: { transactionId } }),
      ]);
      const id = postingId(ledgerId, transactionId);
      if (!transaction || !postings.some((posting) => posting.id === id)) {
        throw new DomainError('not-found', '找不到此交易');
      }
      const home = personalLedgerId(transaction.userId);
      if (home === ledgerId) throw new DomainError('invalid', '請直接刪除此交易');
      const changes = [remove('postings', id)];
      if (postings.length === 1) {
        const posting = { id: postingId(home, transactionId), ledgerId: home, transactionId, date: transaction.date };
        changes.push(save('postings', posting));
      }
      await store.commit(changes);
    },

    async get(userId: string, transactionId: string): Promise<TransactionInput> {
      const transaction = requireOwned(await store.transactions.get(transactionId), userId, '交易');
      const postings = await store.postings.find({ where: { transactionId } });
      const { id, cardId, paymentToolId, channelId, amount, overseas, date, postedOn, note } = transaction;
      const ledgerIds = postings.map((posting) => posting.ledgerId);
      return { id, cardId, paymentToolId, channelId, amount, overseas, date, postedOn, note, ledgerIds };
    },

    async listLedger(
      userId: string,
      ledgerId: string,
      period: { from?: IsoDate; to?: IsoDate } = {},
    ): Promise<LedgerEntry[]> {
      if (period.from !== undefined) requireDate(period.from);
      if (period.to !== undefined) requireDate(period.to);
      await requireRole(store, userId, ledgerId, 'viewer');
      const [ledger, postings] = await Promise.all([
        requireLedger(store, ledgerId),
        store.postings.find({ where: { ledgerId }, range: { field: 'date', ...period } }),
      ]);
      const transactions = await store.transactions.find({
        where: { id: postings.map((posting) => posting.transactionId) },
      });
      const cardIds = [...new Set(transactions.flatMap(({ cardId }) => cardId ?? []))];
      const cards = new Map(
        (cardIds.length ? await store.cards.find({ where: { id: cardIds } }) : []).map(({ id, bankCode, bankName, name }) => [
          id,
          { bankCode, bankName, name },
        ]),
      );
      const ignoredRules = new Set(ledger.ignoredRules);
      return transactions
        .sort((a, b) => chronological(b, a))
        .map((transaction) => ({
          ...toEntry(transaction, ledger.ignoreRewards, ignoredRules),
          card: cards.get(transaction.cardId ?? ''),
        }));
    },
  };
}
