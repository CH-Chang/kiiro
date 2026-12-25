import { periodKey, periodRange, todayInTaipei, type Card, type RewardRule } from '@kiiro/core';
import { useAction } from '../../shared/queries.js';
import { applyRule } from '../cards/apply-rule.js';
import { toInput } from '../cards/card-input.js';
import { setRequirementMet } from '../cards/requirement.js';

export const useConfirmRequirement = () =>
  useAction(async (api, { card, rule, met }: { card: Card; rule: RewardRule; met: boolean }) => {
    const today = todayInTaipei();
    const { period } = rule.requirement!;
    const statementDay = period === 'month' ? null : card.statementDay;
    const from = period === 'campaign' ? (rule.startDate ?? '2000-01-01') : periodRange(periodKey(today, statementDay), statementDay).from;
    const updated = setRequirementMet(rule, card.statementDay, today, met);
    const cap = card.caps.find((item) => item.id === rule.capId);
    await api.cards.update(card.id, applyRule(toInput(card), updated, rule.id, cap));
    await api.transactions.recalculate(card.id, from);
  });
