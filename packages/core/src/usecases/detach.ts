import type { Card } from '../domain/entities.js';
import type { RewardMatcher, RewardRule } from '../domain/rewards.js';
import { save, type Change, type Store } from '../ports/store.js';

const excludedField = {
  channelIds: 'excludedChannelIds',
  categoryIds: 'excludedCategoryIds',
  paymentToolIds: 'excludedPaymentToolIds',
} as const;

type MatcherField = keyof typeof excludedField;

const isRestricted = (match: RewardMatcher, field: MatcherField) =>
  field === 'paymentToolIds'
    ? Boolean(match.paymentToolIds?.length)
    : Boolean(match.channelIds?.length || match.categoryIds?.length);

function detach(card: Card, field: MatcherField, id: string): Card | null {
  const excluded = excludedField[field];
  let changed = false;
  const rules = card.rules.flatMap((rule): RewardRule[] => {
    if (!rule.match[field]?.includes(id) && !rule.match[excluded]?.includes(id)) return [rule];
    changed = true;
    const match: RewardMatcher = {
      ...rule.match,
      [field]: rule.match[field]?.filter((value) => value !== id),
      [excluded]: rule.match[excluded]?.filter((value) => value !== id),
    };
    return isRestricted(rule.match, field) && !isRestricted(match, field) ? [] : [{ ...rule, match }];
  });
  return changed ? { ...card, rules } : null;
}

export async function detachFromCards(store: Store, userId: string, field: MatcherField, id: string): Promise<Change[]> {
  const cards = await store.cards.find({ where: { userId } });
  return cards.flatMap((card) => {
    const updated = detach(card, field, id);
    return updated ? [save('cards', updated)] : [];
  });
}
