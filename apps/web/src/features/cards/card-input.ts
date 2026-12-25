import type { Card, CardInput, RewardRule } from '@kiiro/core';

export const toInput = ({ id: _, userId: __, archived: ___, ...input }: Card): CardInput => input;

const conditions = ({ spendTarget, requirement }: RewardRule) =>
  [spendTarget?.count, spendTarget?.minPurchase, spendTarget?.scope, requirement?.url].join('\n');

export const keepsConditions = (sent: RewardRule[], saved: RewardRule[]) =>
  sent.every((rule, index) => conditions(rule) === conditions(saved[index]));
