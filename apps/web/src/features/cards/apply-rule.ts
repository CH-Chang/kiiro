import type { CardInput, RewardCap, RewardRule } from '@kiiro/core';

export const applyRule = (card: CardInput, rule: RewardRule | null, ruleId: string, cap?: RewardCap): CardInput => {
  const rules = card.rules.filter((item) => item.id !== ruleId);
  if (rule) {
    const index = card.rules.findIndex((item) => item.id === ruleId);
    rules.splice(index < 0 ? rules.length : index, 0, { ...rule, capId: cap?.id });
  }
  const used = new Set(rules.map((item) => item.capId));
  const caps = [...card.caps.filter((item) => item.id !== cap?.id), ...(cap ? [cap] : [])];
  return { ...card, rules, caps: caps.filter((item) => used.has(item.id)) };
};
