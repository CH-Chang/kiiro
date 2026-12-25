import { rewardPeriodKey, type RewardRule } from '@kiiro/core';

export function setRequirementMet(rule: RewardRule, statementDay: number, today: string, met: boolean): RewardRule {
  if (!rule.requirement) return rule;
  const key = rewardPeriodKey(rule.requirement.period, statementDay, today);
  const others = rule.requirement.metIn.filter((item) => item !== key);
  return { ...rule, requirement: { ...rule.requirement, metIn: met ? [...others, key] : others } };
}
