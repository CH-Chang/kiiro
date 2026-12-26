import type { Card } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { optionalImage, optionalText, requireFeeRate, requirePostingDays, requireStatementDay, requireText, validateRewards } from '../domain/validation.js';
import { remove, save } from '../ports/store.js';
import { requireOwned, type Dependencies } from './context.js';

export type CardInput = Omit<Card, 'id' | 'userId' | 'archived'>;

const maxCards = 300;

const validate = (input: CardInput): CardInput => {
  validateRewards(input);
  const isAccount = input.kind === 'account';
  return {
    kind: isAccount ? 'account' : 'card',
    catalogId: input.catalogId,
    bankCode: optionalText(input.bankCode, '銀行代碼', 10),
    bankName: requireText(input.bankName, '銀行名稱', 50),
    name: requireText(input.name, '卡片名稱', 100),
    imageUrl: optionalImage(input.imageUrl),
    note: optionalText(input.note, '備註', 200),
    overseasFeeRate: requireFeeRate(input.overseasFeeRate),
    statementDay: isAccount ? 31 : requireStatementDay(input.statementDay),
    rounding: input.rounding,
    planPolicy: input.planPolicy,
    planSwitches: input.planSwitches,
    rules: input.rules,
    caps: input.caps,
    owned: input.owned,
    postingDays: isAccount ? 0 : requirePostingDays(input.postingDays),
  };
};

export const createCardUsecases = ({ store, createId }: Dependencies) => ({
  list: (userId: string): Promise<Card[]> =>
    store.cards.find({ where: { userId, archived: false }, orderBy: { field: 'bankName', direction: 'asc' } }),

  async create(userId: string, input: CardInput): Promise<Card> {
    const card: Card = { id: createId(), userId, archived: false, ...validate(input) };
    if ((await store.cards.find({ where: { userId }, limit: maxCards })).length === maxCards) {
      throw new DomainError('conflict', `最多只能有 ${maxCards} 張卡片`);
    }
    await store.commit([save('cards', card)]);
    return card;
  },

  async update(userId: string, cardId: string, input: CardInput): Promise<Card> {
    const current = requireOwned(await store.cards.get(cardId), userId, '卡片');
    const card: Card = { ...current, ...validate(input) };
    await store.commit([save('cards', card)]);
    return card;
  },

  async delete(userId: string, cardId: string): Promise<void> {
    const card = requireOwned(await store.cards.get(cardId), userId, '卡片');
    const used = await store.transactions.find({ where: { cardId }, limit: 1 });
    if (used.length) {
      await store.commit([save('cards', { ...card, archived: true })]);
      return;
    }
    const memberships = await store.memberships.find({ where: { userId } });
    const ledgerIds = memberships.map((item) => item.ledgerId);
    const ledgers = ledgerIds.length ? await store.ledgers.find({ where: { id: ledgerIds } }) : [];
    const prefix = `${cardId}:`;
    const cleaned = ledgers
      .filter((ledger) => ledger.ignoredRules.some((key) => key.startsWith(prefix)))
      .map((ledger) =>
        save('ledgers', {
          ...ledger,
          ignoredRules: ledger.ignoredRules.filter((key) => !key.startsWith(prefix)),
        }),
      );
    await store.commit([remove('cards', cardId), ...cleaned]);
  },
});
