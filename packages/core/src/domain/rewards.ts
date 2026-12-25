import { monthKey, statementKey, weekdayOf, type IsoDate } from './calendar.js';

export type RewardPeriod = 'statement' | 'month' | 'campaign';
export type RewardUnit = 'cash' | 'point' | 'mile';
export type Region = 'domestic' | 'overseas';

export interface RewardMatcher {
  channelIds?: string[];
  categoryIds?: string[];
  paymentToolIds?: string[];
  excludedChannelIds?: string[];
  excludedCategoryIds?: string[];
  excludedPaymentToolIds?: string[];
  weekdays?: number[];
  region?: Region;
}

export interface RewardRule {
  id: string;
  name: string;
  rate: number;
  unit: RewardUnit;
  unitValue: number;
  stackGroup: string;
  match: RewardMatcher;
  capId?: string;
  planId?: string;
  minAmount?: number;
  spendTarget?: { amount: number; period: Exclude<RewardPeriod, 'campaign'> };
  requirement?: { period: RewardPeriod; metIn: string[] };
  startDate?: IsoDate;
  endDate?: IsoDate;
}

export interface RewardCap {
  id: string;
  limit: number;
  basis: 'reward' | 'spend';
  period: RewardPeriod;
}

export interface PlanSwitch {
  planId: string;
  from: IsoDate;
}

export interface RewardCard {
  statementDay: number;
  rounding: 'floor' | 'round';
  planPolicy: 'daily' | 'month-end';
  planSwitches: PlanSwitch[];
  rules: RewardRule[];
  caps: RewardCap[];
}

export interface Purchase {
  amount: number;
  date: IsoDate;
  channelId?: string;
  categoryId?: string;
  paymentToolId: string;
  overseas: boolean;
}

export interface RewardLine {
  ruleId: string;
  amount: number;
  units: number;
  unit: RewardUnit;
  capId?: string;
  capPeriod?: string;
  capUsed?: number;
}

export type RewardUsage = Map<string, number>;

const toCents = (value: number) => Math.round(value * 100) / 100;

const includes = <T>(list: T[] | undefined, value: T | undefined) => value !== undefined && Boolean(list?.includes(value));

const acceptsPlace = (match: RewardMatcher, channelId?: string, categoryId?: string) => {
  if (includes(match.excludedChannelIds, channelId) || includes(match.excludedCategoryIds, categoryId)) return false;
  if (!match.channelIds?.length && !match.categoryIds?.length) return true;
  return includes(match.channelIds, channelId) || includes(match.categoryIds, categoryId);
};

const activePlan = (card: RewardCard, date: IsoDate) => {
  const month = monthKey(date);
  let active: PlanSwitch | undefined;
  for (const change of card.planSwitches) {
    const applies = card.planPolicy === 'daily' ? change.from <= date : monthKey(change.from) <= month;
    if (applies && (!active || change.from >= active.from)) active = change;
  }
  return active?.planId;
};

export const rewardPeriodKey = (period: RewardPeriod, statementDay: number, date: IsoDate) => {
  if (period === 'campaign') return 'campaign';
  return period === 'month' ? monthKey(date) : statementKey(date, statementDay);
};

export const isRequirementMet = ({ requirement }: RewardRule, statementDay: number, date: IsoDate) =>
  !requirement || requirement.metIn.includes(rewardPeriodKey(requirement.period, statementDay, date));

const isRunning = (rule: RewardRule, card: RewardCard, date: IsoDate) =>
  isRequirementMet(rule, card.statementDay, date) &&
  (!rule.startDate || date >= rule.startDate) &&
  (!rule.endDate || date <= rule.endDate);

export const rulesForChannel = (
  card: RewardCard,
  channel: { id: string; categoryId: string },
  date: IsoDate,
): RewardRule[] =>
  card.rules
    .filter((rule) => isRunning(rule, card, date) && acceptsPlace(rule.match, channel.id, channel.categoryId))
    .sort((a, b) => b.rate * b.unitValue - a.rate * a.unitValue);

const capKey = (capId: string, period: string) => `cap:${capId}:${period}`;
const spendKey = (period: RewardPeriod, key: string) => `spend:${period}:${key}`;
const spendPeriods = ['month', 'statement'] as const;

const add = (usage: RewardUsage, key: string, value: number) => usage.set(key, (usage.get(key) ?? 0) + value);

export function trackSpend(usage: RewardUsage, card: RewardCard, purchase: Pick<Purchase, 'amount' | 'date'>) {
  for (const period of spendPeriods) {
    add(usage, spendKey(period, rewardPeriodKey(period, card.statementDay, purchase.date)), purchase.amount);
  }
}

export function trackCaps(usage: RewardUsage, lines: readonly RewardLine[]) {
  for (const { capId, capPeriod, capUsed = 0 } of lines) {
    if (capId && capPeriod) add(usage, capKey(capId, capPeriod), capUsed);
  }
}

export const capUsageOn = (usage: RewardUsage, cap: RewardCap, card: RewardCard, date: IsoDate) =>
  usage.get(capKey(cap.id, rewardPeriodKey(cap.period, card.statementDay, date))) ?? 0;

export function calculateRewards(card: RewardCard, purchase: Purchase, usage: RewardUsage = new Map()): RewardLine[] {
  const { amount, date } = purchase;
  if (!Number.isFinite(amount) || amount <= 0) throw new RangeError('Amount must be positive');

  const planId = activePlan(card, date);
  const weekday = weekdayOf(date);
  const region: Region = purchase.overseas ? 'overseas' : 'domestic';
  const caps = new Map(card.caps.map((cap) => [cap.id, cap]));
  const used = new Map<string, number>();
  const groups = new Map<string, RewardRule[]>();

  const reachesTarget = ({ spendTarget }: RewardRule) => {
    if (!spendTarget) return true;
    const key = spendKey(spendTarget.period, rewardPeriodKey(spendTarget.period, card.statementDay, date));
    return (usage.get(key) ?? 0) + amount >= spendTarget.amount;
  };

  const qualifies = (rule: RewardRule) =>
    isRunning(rule, card, date) &&
    (!rule.planId || rule.planId === planId) &&
    amount >= (rule.minAmount ?? 0) &&
    (!rule.match.region || rule.match.region === region) &&
    (!rule.match.weekdays?.length || rule.match.weekdays.includes(weekday)) &&
    (!rule.match.paymentToolIds?.length || rule.match.paymentToolIds.includes(purchase.paymentToolId)) &&
    !includes(rule.match.excludedPaymentToolIds, purchase.paymentToolId) &&
    acceptsPlace(rule.match, purchase.channelId, purchase.categoryId) &&
    reachesTarget(rule);

  for (const rule of card.rules) {
    if (!qualifies(rule)) continue;
    const group = groups.get(rule.stackGroup);
    if (group) group.push(rule);
    else groups.set(rule.stackGroup, [rule]);
  }

  const evaluate = (rule: RewardRule): RewardLine => {
    const earn = (spend: number) => Math[card.rounding](Math.round(spend * rule.rate * 100) / 10_000);
    const line = (units: number) => ({ ruleId: rule.id, unit: rule.unit, units, amount: toCents(units * rule.unitValue) });
    if (!rule.capId) return line(earn(amount));

    const cap = caps.get(rule.capId);
    if (!cap) throw new Error(`Unknown reward cap: ${rule.capId}`);
    const capPeriod = rewardPeriodKey(cap.period, card.statementDay, date);
    const left = Math.max(0, cap.limit - capUsageOn(usage, cap, card, date));
    const taken = used.get(cap.id) ?? 0;
    if (cap.basis === 'spend') {
      const eligible = Math.min(amount, left);
      return { ...line(earn(eligible)), capId: cap.id, capPeriod, capUsed: toCents(Math.max(0, eligible - taken)) };
    }
    const units = Math.min(earn(amount), Math.max(0, left - taken));
    return { ...line(units), capId: cap.id, capPeriod, capUsed: units };
  };

  const lines: RewardLine[] = [];
  for (const rules of groups.values()) {
    const best = rules.map(evaluate).reduce((a, b) => (b.amount > a.amount ? b : a));
    if (best.amount <= 0) continue;
    if (best.capId) add(used, best.capId, best.capUsed!);
    lines.push(best);
  }
  return lines;
}
