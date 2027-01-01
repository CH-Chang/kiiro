export type IsoDate = string;

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

export declare function parseIsoDate(date: IsoDate): { year: number; month: number; day: number };
export declare function monthKey(date: IsoDate): string;
export declare function statementKey(date: IsoDate, statementDay: number): IsoDate;
export declare function weekdayOf(date: IsoDate): number;
export declare function addDays(date: IsoDate, days: number): IsoDate;
export declare function daysBetween(from: IsoDate, to: IsoDate): number;
export declare function lastDayOfMonth(year: number, month: number): IsoDate;
export declare function periodKey(date: IsoDate, statementDay: number | null): string;
export declare function periodRange(key: string, statementDay: number | null): DateRange;
export declare function todayInTaipei(now?: Date): IsoDate;

export type ExpiryLevel = 'valid' | 'notice' | 'warning' | 'urgent' | 'expired';

export interface ExpiryStatus {
  validThrough: IsoDate;
  daysLeft: number;
  level: ExpiryLevel;
}

export declare function expiryStatus(expiry: string, today: IsoDate): ExpiryStatus;

export interface LedgerSchedule {
  statementDay: number | null;
  closings: IsoDate[];
}

export declare function closingOf(key: string, ledger: LedgerSchedule): IsoDate | undefined;
export declare function previousLedgerPeriod(key: string, ledger: LedgerSchedule): string;
export declare function ledgerPeriodRange(key: string, ledger: LedgerSchedule): DateRange;
export declare function ledgerPeriodOf(date: IsoDate, ledger: LedgerSchedule): string;

export declare function withSubcategories(
  ids: readonly string[],
  categories: readonly { id: string; parentId: string | null }[],
): string[];

export type CardKind = 'card' | 'account';

export declare function sourcesOf(tool: { id: string; needsCard: boolean }): CardKind[];

export interface RecordedPurchase {
  channelId: string | null;
  channelName: string;
  cardId: string | null;
  paymentToolId: string;
  note: string;
  amount: number;
  date: IsoDate;
  createdAt: string;
}

export interface PurchaseSuggestion {
  channelId: string | null;
  channelName: string;
  cardId: string | null;
  paymentToolId: string;
  note: string;
  amount: number;
  days: number;
}

export declare const habitWindow: number;
export declare function suggestPurchases(history: RecordedPurchase[], now: Date): PurchaseSuggestion[];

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

export type Rounding = 'round' | 'floor' | 'round-statement' | 'floor-statement';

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

export interface RewardUsage {
  readonly __brand: 'RewardUsage';
}

export declare function createRewardUsage(): RewardUsage;
export declare function trackSpend(usage: RewardUsage, card: RewardCard, purchase: Purchase, sign?: 1 | -1): void;
export declare function trackRewards(usage: RewardUsage, lines: readonly RewardLine[]): void;
export declare function capUsageOn(usage: RewardUsage, cap: RewardCap, card: RewardCard, date: IsoDate): number;
export declare function targetProgressOn(
  usage: RewardUsage,
  rule: RewardRule,
  card: RewardCard,
  date: IsoDate,
): { amount: number; count: number };
export declare function calculateRewards(card: RewardCard, purchase: Purchase, usage?: RewardUsage): RewardLine[];
export declare function activePlan(card: RewardCard, date: IsoDate): string | undefined;
export declare function rewardPeriodKey(period: RewardPeriod, statementDay: number, date: IsoDate): string;
export declare function postingDate(
  card: Pick<RewardCard, 'postingDays'>,
  purchase: Pick<Purchase, 'date' | 'postedOn'>,
): IsoDate;
export declare function isRequirementMet(rule: Pick<RewardRule, 'requirement'>, statementDay: number, date: IsoDate): boolean;
export declare function isRuleActive(rule: RewardRule, card: RewardCard, date: IsoDate): boolean;
export declare function rulesForChannel(
  card: RewardCard,
  channel: { id: string; categoryId: string },
  date: IsoDate,
): RewardRule[];
