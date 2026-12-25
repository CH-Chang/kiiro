import type { Category, Channel, PaymentTool, RewardCap, RewardPeriod, RewardRule, RewardUnit, SpendTarget } from '@kiiro/core';
import { formatAmount } from '../../shared/format.js';
import { weekdays } from '../../shared/months.js';

export const periodNames: Record<RewardPeriod, string> = { month: '每月', statement: '每期帳單', campaign: '活動期間' };
export const unitNames: Record<RewardUnit, string> = { cash: '元', point: '點', mile: '哩' };

export interface RuleNames {
  channels: Channel[];
  categories: Category[];
  tools: PaymentTool[];
}

const namesOf = (ids: string[] | undefined, items: readonly { id: string; name: string }[]) =>
  items.filter((item) => ids?.includes(item.id)).map((item) => item.name);

const nameLimit = 6;
const listNames = (names: string[]) =>
  names.length > nameLimit ? `${names.slice(0, nameLimit).join('、')} 等 ${names.length} 個` : names.join('、');

export const describeCap = (cap: RewardCap, unit: RewardUnit) =>
  cap.basis === 'spend'
    ? `${periodNames[cap.period]}前 ${formatAmount(cap.limit)} 元消費`
    : `${periodNames[cap.period]}最多 ${formatAmount(cap.limit)} ${unitNames[unit]}`;

export function describeTarget({ amount, count, minPurchase, scope, period }: SpendTarget) {
  const goals = [amount > 0 && `${formatAmount(amount)} 元`, count && `${count} 筆`].filter(Boolean).join('、');
  const limits = [minPurchase && `每筆滿 ${formatAmount(minPurchase)} 元才算`, scope === 'rule' && '只算符合條件的消費'];
  return [`${periodNames[period]}刷滿 ${goals}`, ...limits].filter(Boolean).join(',');
}

export function describeParts(rule: RewardRule, { channels, categories, tools }: RuleNames) {
  const { match, planId, minAmount, spendTarget, requirement, startDate, endDate } = rule;
  const excluded = listNames([
    ...namesOf(match.excludedChannelIds, channels),
    ...namesOf(match.excludedCategoryIds, categories),
    ...namesOf(match.excludedPaymentToolIds, tools),
  ]);
  return {
    region: match.region && (match.region === 'overseas' ? '海外消費' : '國內消費'),
    place: listNames([...namesOf(match.categoryIds, categories), ...namesOf(match.channelIds, channels)]),
    tool: namesOf(match.paymentToolIds, tools).join('、'),
    weekdays: match.weekdays?.length ? `每週${match.weekdays.map((day) => weekdays[day]).join('、')}` : '',
    dates: startDate || endDate ? `${startDate ?? '即日起'} 至 ${endDate ?? '無期限'}` : '',
    minimum: minAmount && `單筆滿 ${formatAmount(minAmount)} 元`,
    target: spendTarget && describeTarget(spendTarget),
    requirement: requirement && `${periodNames[requirement.period]}達成登錄等條件`,
    exclude: excluded && `不含${excluded}`,
    plan: planId && `切換到「${planId}」`,
  } as Partial<Record<string, string>>;
}

export function describeRule(rule: RewardRule, names: RuleNames) {
  const { region, place, tool, weekdays: days, dates, minimum, target, exclude, plan } = describeParts(rule, names);
  return [region, place || '所有通路', tool || '所有付款方式', days, plan, minimum, target, exclude, dates]
    .filter(Boolean)
    .join(' · ');
}
