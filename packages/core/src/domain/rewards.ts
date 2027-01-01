import { addDays, monthKey, statementKey, weekdayOf, type IsoDate } from './calendar.js';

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

export interface SpendTarget {
  amount: number;
  count?: number;
  minPurchase?: number;
  scope?: 'rule';
  period: RewardPeriod;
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
  spendTarget?: SpendTarget;
  requirement?: { period: RewardPeriod; metIn: string[]; url?: string };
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

export const roundings = ['round', 'floor', 'round-statement', 'floor-statement'] as const;
export type Rounding = (typeof roundings)[number];

export interface RewardCard {
  statementDay: number;
  postingDays?: number;
  rounding: Rounding;
  planPolicy: 'daily' | 'month-end';
  planSwitches: PlanSwitch[];
  rules: RewardRule[];
  caps: RewardCap[];
}

export interface Purchase {
  amount: number;
  date: IsoDate;
  postedOn?: IsoDate | null;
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
  exact?: number;
  statement?: string;
}

export type RewardUsage = Map<string, number>;

const toCents = (value: number) => Math.round(value * 100) / 100;

const includes = <T>(list: T[] | undefined, value: T | undefined) => value !== undefined && Boolean(list?.includes(value));

const acceptsPlace = (match: RewardMatcher, channelId?: string, categoryId?: string) => {
  if (includes(match.excludedChannelIds, channelId) || includes(match.excludedCategoryIds, categoryId)) return false;
  if (!match.channelIds?.length && !match.categoryIds?.length) return true;
  return includes(match.channelIds, channelId) || includes(match.categoryIds, categoryId);
};

export const activePlan = (card: RewardCard, date: IsoDate) => {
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

export const postingDate = (card: Pick<RewardCard, 'postingDays'>, { date, postedOn }: Pick<Purchase, 'date' | 'postedOn'>) =>
  postedOn ?? (card.postingDays ? addDays(date, card.postingDays) : date);

const dateFor = (period: RewardPeriod, card: RewardCard, purchase: Purchase) =>
  period === 'statement' ? postingDate(card, purchase) : purchase.date;

export const isRequirementMet = ({ requirement }: RewardRule, statementDay: number, date: IsoDate) =>
  !requirement || requirement.metIn.includes(rewardPeriodKey(requirement.period, statementDay, date));

const isInSeason = (rule: RewardRule, date: IsoDate) =>
  (!rule.startDate || date >= rule.startDate) && (!rule.endDate || date <= rule.endDate);

const isRunning = (rule: RewardRule, card: RewardCard, date: IsoDate) =>
  isRequirementMet(rule, card.statementDay, date) && isInSeason(rule, date);

export const isRuleActive = (rule: RewardRule, card: RewardCard, date: IsoDate) =>
  isRunning(rule, card, date) && (!rule.planId || rule.planId === activePlan(card, date));

const accepts = ({ match }: RewardRule, purchase: Purchase) =>
  (!match.region || match.region === (purchase.overseas ? 'overseas' : 'domestic')) &&
  (!match.weekdays?.length || match.weekdays.includes(weekdayOf(purchase.date))) &&
  (!match.paymentToolIds?.length || match.paymentToolIds.includes(purchase.paymentToolId)) &&
  !includes(match.excludedPaymentToolIds, purchase.paymentToolId) &&
  acceptsPlace(match, purchase.channelId, purchase.categoryId);

export const rulesForChannel = (
  card: RewardCard,
  channel: { id: string; categoryId: string },
  date: IsoDate,
): RewardRule[] =>
  card.rules
    .filter((rule) => isRunning(rule, card, date) && acceptsPlace(rule.match, channel.id, channel.categoryId))
    .sort((a, b) => b.rate * b.unitValue - a.rate * a.unitValue);

const toPrecise = (units: number) => Math.round(units * 10_000) / 10_000;

const capKey = (capId: string, period: string) => `cap:${capId}:${period}`;
const targetKey = (kind: 'amount' | 'count', ruleId: string, period: string) => `target:${kind}:${ruleId}:${period}`;

const add = (usage: RewardUsage, key: string, value: number) => usage.set(key, (usage.get(key) ?? 0) + value);

const countsToward = (card: RewardCard, rule: RewardRule, purchase: Purchase) => {
  const { period, scope, minPurchase = 0 } = rule.spendTarget!;
  if (purchase.amount < minPurchase) return false;
  if ((period === 'campaign' || scope === 'rule') && !isInSeason(rule, purchase.date)) return false;
  if (scope !== 'rule') return true;
  return (
    purchase.amount >= (rule.minAmount ?? 0) &&
    (!rule.planId || rule.planId === activePlan(card, purchase.date)) &&
    accepts(rule, purchase)
  );
};

export function trackSpend(usage: RewardUsage, card: RewardCard, purchase: Purchase, sign: 1 | -1 = 1) {
  for (const rule of card.rules) {
    if (!rule.spendTarget || !countsToward(card, rule, purchase)) continue;
    const period = rewardPeriodKey(rule.spendTarget.period, card.statementDay, dateFor(rule.spendTarget.period, card, purchase));
    add(usage, targetKey('amount', rule.id, period), sign * purchase.amount);
    add(usage, targetKey('count', rule.id, period), sign);
  }
}

export const targetProgressOn = (usage: RewardUsage, rule: RewardRule, card: RewardCard, date: IsoDate) => {
  const period = rewardPeriodKey(rule.spendTarget!.period, card.statementDay, date);
  return {
    amount: toCents(usage.get(targetKey('amount', rule.id, period)) ?? 0),
    count: usage.get(targetKey('count', rule.id, period)) ?? 0,
  };
};

const exactKey = (ruleId: string, period: string) => `exact:${ruleId}:${period}`;

export function trackRewards(usage: RewardUsage, lines: readonly RewardLine[]) {
  for (const { ruleId, exact, statement, capId, capPeriod, capUsed = 0 } of lines) {
    if (capId && capPeriod) add(usage, capKey(capId, capPeriod), capUsed);
    if (exact && statement) add(usage, exactKey(ruleId, statement), exact);
  }
}

export const capUsageOn = (usage: RewardUsage, cap: RewardCap, card: RewardCard, date: IsoDate) =>
  usage.get(capKey(cap.id, rewardPeriodKey(cap.period, card.statementDay, date))) ?? 0;

export function calculateRewards(card: RewardCard, purchase: Purchase, usage: RewardUsage = new Map()): RewardLine[] {
  const { amount, date } = purchase;
  if (!Number.isFinite(amount) || amount <= 0) throw new RangeError('Amount must be positive');

  const planId = activePlan(card, date);
  const caps = new Map(card.caps.map((cap) => [cap.id, cap]));
  const used = new Map<string, number>();
  const unitValues = new Map(card.rules.map((rule) => [rule.id, rule.unitValue]));
  const groups = new Map<string, RewardRule[]>();

  const reachesTarget = (rule: RewardRule) => {
    const target = rule.spendTarget;
    if (!target) return true;
    const progress = targetProgressOn(usage, rule, card, dateFor(target.period, card, purchase));
    const counts = countsToward(card, rule, purchase);
    return (
      progress.amount + (counts ? amount : 0) >= target.amount && progress.count + (counts ? 1 : 0) >= (target.count ?? 0)
    );
  };

  const qualifies = (rule: RewardRule) =>
    isInSeason(rule, date) &&
    (!rule.requirement || isRequirementMet(rule, card.statementDay, dateFor(rule.requirement.period, card, purchase))) &&
    (!rule.planId || rule.planId === planId) &&
    amount >= (rule.minAmount ?? 0) &&
    accepts(rule, purchase) &&
    reachesTarget(rule);

  for (const rule of card.rules) {
    if (!qualifies(rule)) continue;
    const group = groups.get(rule.stackGroup);
    if (group) group.push(rule);
    else groups.set(rule.stackGroup, [rule]);
  }

  const [direction, scope] = card.rounding.split('-') as ['floor' | 'round', 'statement'?];
  const roundUnits = (units: number) => Math[direction](toPrecise(units));
  const statement = scope && rewardPeriodKey('statement', card.statementDay, postingDate(card, purchase));
  const worth = ({ ruleId, exact, units }: RewardLine) => (exact ?? units) * unitValues.get(ruleId)!;

  const evaluate = (rule: RewardRule): RewardLine => {
    const earn = (spend: number) => (statement ? toPrecise((spend * rule.rate) / 100) : roundUnits((spend * rule.rate) / 100));
    const line = (earned: number) => {
      const before = statement ? (usage.get(exactKey(rule.id, statement)) ?? 0) : 0;
      const units = statement ? roundUnits(before + earned) - roundUnits(before) : earned;
      const reward = { ruleId: rule.id, unit: rule.unit, units, amount: toCents(units * rule.unitValue) };
      return statement ? { ...reward, exact: earned, statement } : reward;
    };
    if (!rule.capId) return line(earn(amount));

    const cap = caps.get(rule.capId);
    if (!cap) throw new Error(`Unknown reward cap: ${rule.capId}`);
    const capDate = dateFor(cap.period, card, purchase);
    const capPeriod = rewardPeriodKey(cap.period, card.statementDay, capDate);
    const left = Math.max(0, cap.limit - capUsageOn(usage, cap, card, capDate));
    const taken = used.get(cap.id) ?? 0;
    if (cap.basis === 'spend') {
      const eligible = Math.min(amount, left);
      return { ...line(earn(eligible)), capId: cap.id, capPeriod, capUsed: toCents(Math.max(0, eligible - taken)) };
    }
    const earned = Math.min(earn(amount), Math.max(0, toPrecise(left - taken)));
    return { ...line(earned), capId: cap.id, capPeriod, capUsed: earned };
  };

  const lines: RewardLine[] = [];
  for (const rules of groups.values()) {
    const best = rules.map(evaluate).reduce((a, b) => (worth(b) > worth(a) ? b : a));
    if (worth(best) <= 0) continue;
    if (best.capId) add(used, best.capId, best.capUsed!);
    lines.push(best);
  }
  return lines;
}
