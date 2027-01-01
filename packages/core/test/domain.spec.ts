import { describe, expect, it } from 'vitest';
import { periodRange, statementKey, todayInTaipei } from '../src/domain/calendar.js';
import { expiryStatus } from '../src/domain/expiry.js';
import { ledgerPeriodOf, ledgerPeriodRange } from '../src/domain/ledger-period.js';
import {
  calculateRewards,
  isRuleActive,
  rulesForChannel,
  targetProgressOn,
  trackRewards,
  trackSpend,
  type Purchase,
  type RewardCard,
  type RewardLine,
  type RewardRule,
  type RewardUsage,
} from '../src/domain/rewards.js';

const rule = (overrides: Partial<RewardRule> & Pick<RewardRule, 'id' | 'rate'>): RewardRule => ({
  name: overrides.id,
  stackGroup: 'bonus',
  match: {},
  unit: 'cash',
  unitValue: 1,
  ...overrides,
});

const card = (overrides: Partial<RewardCard> = {}): RewardCard => ({
  statementDay: 10,
  rounding: 'floor',
  planPolicy: 'daily',
  planSwitches: [],
  rules: [],
  caps: [],
  ...overrides,
});

const purchase = (overrides: Partial<Purchase> = {}): Purchase => ({
  amount: 1000,
  date: '2026-10-05',
  channelId: 'store',
  categoryId: 'shopping',
  paymentToolId: 'line-pay',
  overseas: false,
  ...overrides,
});

const total = (lines: RewardLine[]) => lines.reduce((sum, line) => sum + line.amount, 0);

const usageOf = (target: RewardCard, purchases: { spent: Purchase; lines?: RewardLine[] }[]) => {
  const usage: RewardUsage = new Map();
  for (const { spent, lines = [] } of purchases) {
    trackSpend(usage, target, spent);
    trackRewards(usage, lines);
  }
  return usage;
};

describe('calculateRewards', () => {
  const base = rule({ id: 'base', rate: 1, stackGroup: 'base' });

  it('adds groups and keeps only the best rule within a group', () => {
    const rules = [
      base,
      rule({ id: 'channel', rate: 2, match: { channelIds: ['store'] } }),
      rule({ id: 'tool', rate: 3, match: { paymentToolIds: ['line-pay'] } }),
    ];
    const lines = calculateRewards(card({ rules }), purchase());
    expect(lines.map((line) => line.ruleId)).toEqual(['base', 'tool']);
    expect(total(lines)).toBe(40);
  });

  it('requires every specified dimension to match', () => {
    const rules = [rule({ id: 'both', rate: 5, match: { channelIds: ['store'], paymentToolIds: ['line-pay'] } })];
    expect(total(calculateRewards(card({ rules }), purchase()))).toBe(50);
    expect(total(calculateRewards(card({ rules }), purchase({ paymentToolId: 'physical' })))).toBe(0);
    expect(total(calculateRewards(card({ rules }), purchase({ channelId: undefined })))).toBe(0);
  });

  it('honours exclusions and unmet requirements', () => {
    const rules = [
      rule({ id: 'excluded', rate: 5, match: { excludedChannelIds: ['store'] } }),
      rule({ id: 'unregistered', rate: 9, requirement: { period: 'campaign', metIn: [] } }),
    ];
    expect(total(calculateRewards(card({ rules }), purchase()))).toBe(0);
  });

  it('shares one cap across rules and earlier purchases in the same period', () => {
    const shared = card({
      rules: [
        rule({ id: 'a', rate: 5, stackGroup: 'a', capId: 'cap' }),
        rule({ id: 'b', rate: 5, stackGroup: 'b', capId: 'cap' }),
      ],
      caps: [{ id: 'cap', limit: 100, basis: 'reward', period: 'month' }],
    });
    const used = (capPeriod: string, capUsed: number): RewardLine => ({ ruleId: 'a', unit: 'cash', units: capUsed, amount: capUsed, capId: 'cap', capPeriod, capUsed });
    const usage = usageOf(shared, [{ spent: purchase(), lines: [used('2026-10', 30), used('2026-09', 90)] }]);
    expect(calculateRewards(shared, purchase(), usage).map((line) => line.amount)).toEqual([50, 20]);
  });

  it('falls back to a lower uncapped rule once the better one is exhausted', () => {
    const result = calculateRewards(
      card({
        rules: [rule({ id: 'high', rate: 10, capId: 'cap' }), rule({ id: 'low', rate: 2 })],
        caps: [{ id: 'cap', limit: 5, basis: 'reward', period: 'statement' }],
      }),
      purchase(),
    );
    expect(result).toEqual([{ ruleId: 'low', unit: 'cash', units: 20, amount: 20 }]);
  });

  it('resolves switchable plans daily or by the last choice of the month', () => {
    const plans = {
      rules: [rule({ id: 'x', rate: 1, planId: 'x' }), rule({ id: 'y', rate: 3, planId: 'y' })],
      planSwitches: [
        { planId: 'y', from: '2026-10-20' },
        { planId: 'x', from: '2026-10-01' },
      ],
    };
    expect(total(calculateRewards(card(plans), purchase()))).toBe(10);
    expect(total(calculateRewards(card({ ...plans, planPolicy: 'month-end' }), purchase()))).toBe(30);
  });

  it('applies the configured rounding without floating point drift', () => {
    const rules = [rule({ id: 'r', rate: 1.1 })];
    expect(total(calculateRewards(card({ rules }), purchase({ amount: 100 })))).toBe(1);
    expect(total(calculateRewards(card({ rules }), purchase({ amount: 3000 })))).toBe(33);
    expect(total(calculateRewards(card({ rules, rounding: 'round' }), purchase({ amount: 150 })))).toBe(2);
  });

  it('rejects invalid amounts', () => {
    expect(() => calculateRewards(card(), purchase({ amount: 0 }))).toThrow(RangeError);
    expect(() => calculateRewards(card(), purchase({ amount: Number.NaN }))).toThrow(RangeError);
  });
});

describe('Taiwanese card campaigns', () => {
  it('matches a listed channel or category, while exclusions always win', () => {
    const either = card({ rules: [rule({ id: 'r', rate: 5, match: { channelIds: ['store'], categoryIds: ['dining'] } })] });
    expect(total(calculateRewards(either, purchase()))).toBe(50);
    expect(total(calculateRewards(either, purchase({ channelId: 'cafe', categoryId: 'dining' })))).toBe(50);
    expect(total(calculateRewards(either, purchase({ channelId: 'cafe', categoryId: 'travel' })))).toBe(0);
    either.rules[0].match.excludedChannelIds = ['cafe'];
    expect(total(calculateRewards(either, purchase({ channelId: 'cafe', categoryId: 'dining' })))).toBe(0);
  });

  it('limits rules to weekdays and regions', () => {
    const rules = [
      rule({ id: 'monday', rate: 5, stackGroup: 'a', match: { weekdays: [1] } }),
      rule({ id: 'overseas', rate: 3, stackGroup: 'b', match: { region: 'overseas' } }),
    ];
    expect(total(calculateRewards(card({ rules }), purchase()))).toBe(50);
    expect(total(calculateRewards(card({ rules }), purchase({ date: '2026-10-06', overseas: true })))).toBe(30);
  });

  it('counts a requirement only in the periods where it was met', () => {
    const rules = [rule({ id: 'r', rate: 5, requirement: { period: 'month', metIn: ['2026-10'] } })];
    expect(total(calculateRewards(card({ rules }), purchase()))).toBe(50);
    expect(total(calculateRewards(card({ rules }), purchase({ date: '2026-11-05' })))).toBe(0);
  });

  it('counts a purchase once against a spend cap shared by several rules', () => {
    const capped = card({
      rules: [
        rule({ id: 'a', rate: 5, stackGroup: 'a', capId: 'cap' }),
        rule({ id: 'b', rate: 2, stackGroup: 'b', capId: 'cap' }),
      ],
      caps: [{ id: 'cap', limit: 1500, basis: 'spend', period: 'month' }],
    });
    const first = calculateRewards(capped, purchase());
    expect(total(first)).toBe(70);
    expect(first.map((line) => line.capUsed)).toEqual([1000, 0]);
    const usage = usageOf(capped, [{ spent: purchase(), lines: first }]);
    expect(total(calculateRewards(capped, purchase(), usage))).toBe(35);
  });

  it('unlocks a rule once spending in the period reaches the target', () => {
    const target = card({ rules: [rule({ id: 'r', rate: 5, spendTarget: { amount: 3000, period: 'month' } })] });
    expect(calculateRewards(target, purchase())).toEqual([]);
    const usage = usageOf(target, [{ spent: purchase({ amount: 2000 }) }]);
    expect(total(calculateRewards(target, purchase(), usage))).toBe(50);
    expect(calculateRewards(target, purchase({ date: '2026-11-05' }), usage)).toEqual([]);
  });

  it('requires both the amount and the number of qualifying purchases', () => {
    const spendTarget = { amount: 2500, count: 3, minPurchase: 100, scope: 'rule', period: 'month' } as const;
    const target = card({ rules: [rule({ id: 'r', rate: 5, match: { categoryIds: ['dining'] }, spendTarget })] });
    const dining = purchase({ categoryId: 'dining' });
    const ignored = [{ spent: purchase({ amount: 9000 }) }, { spent: { ...dining, amount: 99 } }];
    const twice = usageOf(target, [...ignored, { spent: dining }]);
    expect(calculateRewards(target, dining, twice)).toEqual([]);
    const enough = usageOf(target, [...ignored, { spent: dining }, { spent: dining }]);
    expect(targetProgressOn(enough, target.rules[0], target, dining.date)).toEqual({ amount: 2000, count: 2 });
    expect(total(calculateRewards(target, dining, enough))).toBe(50);
  });

  it('counts only purchases the rule would reward when the target is scoped to it', () => {
    const spendTarget = { amount: 0, count: 2, scope: 'rule', period: 'month' } as const;
    const target = card({
      planSwitches: [{ planId: 'A', from: '2026-10-03' }],
      rules: [rule({ id: 'r', rate: 5, minAmount: 500, planId: 'A', spendTarget })],
    });
    const rejected = usageOf(target, [{ spent: purchase({ amount: 50 }) }, { spent: purchase({ date: '2026-10-02' }) }]);
    expect(calculateRewards(target, purchase(), rejected)).toEqual([]);
    expect(total(calculateRewards(target, purchase(), usageOf(target, [{ spent: purchase() }])))).toBe(50);
  });

  it('rounds the total of a statement instead of each purchase', () => {
    const spend = (rounding: RewardCard['rounding'], amounts: number[], overrides: Partial<RewardCard> = {}) => {
      const target = card({ rounding, statementDay: 10, rules: [rule({ id: 'r', rate: 1, minAmount: 0 })], ...overrides });
      const usage: RewardUsage = new Map();
      return amounts.map((amount) => {
        const lines = calculateRewards(target, purchase({ amount }), usage);
        trackRewards(usage, lines);
        return total(lines);
      });
    };
    expect(spend('round', [149, 149, 149])).toEqual([1, 1, 1]);
    expect(spend('round-statement', [149, 149, 149])).toEqual([1, 2, 1]);
    expect(spend('floor-statement', [150, 150, 99])).toEqual([1, 2, 0]);
    const caps = [{ id: 'cap', limit: 3, basis: 'reward' as const, period: 'statement' as const }];
    const capped = { caps, rules: [rule({ id: 'r', rate: 1, minAmount: 0, capId: 'cap' })] };
    expect(spend('floor-statement', [149, 149, 149], capped)).toEqual([1, 1, 1]);
  });

  it('starts the next ledger period after an early closing', () => {
    const ledger = { statementDay: null, closings: ['2026-12-18'] };
    expect(ledgerPeriodRange('2026-12', ledger)).toEqual({ from: '2026-12-01', to: '2026-12-18' });
    expect(ledgerPeriodRange('2027-01', ledger)).toEqual({ from: '2026-12-19', to: '2027-01-31' });
    expect(['2026-12-18', '2026-12-19', '2027-01-31'].map((date) => ledgerPeriodOf(date, ledger))).toEqual(['2026-12', '2027-01', '2027-01']);
    const monthly = { statementDay: 20, closings: ['2026-12-18', '2027-01-19'] };
    expect(ledgerPeriodRange('2027-01-20', monthly)).toEqual({ from: '2026-12-19', to: '2027-01-19' });
  });

  it('accumulates a campaign target only between its dates', () => {
    const rules = [rule({ id: 'r', rate: 5, startDate: '2026-09-15', endDate: '2026-10-31', spendTarget: { amount: 2000, period: 'campaign' } })];
    const campaign = card({ rules });
    const before = usageOf(campaign, [{ spent: purchase({ date: '2026-09-14' }) }]);
    expect(calculateRewards(campaign, purchase(), before)).toEqual([]);
    const during = usageOf(campaign, [{ spent: purchase({ date: '2026-09-15' }) }]);
    expect(total(calculateRewards(campaign, purchase(), during))).toBe(50);
  });

  it('values points and miles, compares them with cash and caps them in units', () => {
    const rules = [
      rule({ id: 'cash', rate: 1.5 }),
      rule({ id: 'miles', rate: 5, unit: 'mile', unitValue: 0.4, capId: 'cap' }),
    ];
    const travel = card({ rules, caps: [{ id: 'cap', limit: 45, basis: 'reward', period: 'month' }] });
    expect(calculateRewards(travel, purchase())).toMatchObject([{ ruleId: 'miles', units: 45, amount: 18, capUsed: 45 }]);
    expect(calculateRewards(travel, purchase({ amount: 2000 }))).toMatchObject([{ ruleId: 'cash', amount: 30 }]);
  });
});

describe('statementKey', () => {
  it.each([
    ['2026-10-10', 10, '2026-10-10'],
    ['2026-12-11', 10, '2027-01-10'],
    ['2026-02-28', 31, '2026-02-28'],
    ['2026-01-31', 30, '2026-02-28'],
    ['2026-03-01', 31, '2026-03-31'],
  ])('maps %s with statement day %i to %s', (date, day, expected) => {
    expect(statementKey(date, day)).toBe(expected);
  });

  it('rejects impossible dates', () => {
    expect(() => statementKey('2026-02-30', 10)).toThrow(RangeError);
  });
});

describe('periodRange', () => {
  it.each([
    ['2026-10-10', 10, '2026-09-11', '2026-10-10'],
    ['2027-01-10', 10, '2026-12-11', '2027-01-10'],
    ['2027-02-28', 31, '2027-02-01', '2027-02-28'],
    ['2027-03-31', 31, '2027-03-01', '2027-03-31'],
    ['2027-03-30', 30, '2027-03-01', '2027-03-30'],
    ['2026-02', null, '2026-02-01', '2026-02-28'],
  ])('%s with statement day %s spans %s to %s', (key, day, from, to) => {
    expect(periodRange(key, day)).toEqual({ from, to });
  });

  it('uses the Taipei calendar day', () => {
    expect(todayInTaipei(new Date('2026-12-31T21:00:00Z'))).toBe('2027-01-01');
  });
});

describe('expiryStatus', () => {
  it.each([
    ['2026-12-31', 0, 'urgent'],
    ['2027-01-01', -1, 'expired'],
    ['2026-12-01', 30, 'warning'],
    ['2026-11-01', 60, 'notice'],
    ['2026-10-31', 61, 'valid'],
  ])('on %s has %i days left and is %s', (today, daysLeft, level) => {
    expect(expiryStatus('12/26', today)).toEqual({ validThrough: '2026-12-31', daysLeft, level });
  });

  it('rejects malformed input', () => {
    expect(() => expiryStatus('13/26', '2026-01-01')).toThrow(RangeError);
  });
});

it('treats a rule as active only in season, with its requirement met and its plan chosen', () => {
  const rules = [
    rule({ id: 'plain', rate: 1 }),
    rule({ id: 'ended', rate: 1, endDate: '2026-10-04' }),
    rule({ id: 'future', rate: 1, startDate: '2026-10-06' }),
    rule({ id: 'unmet', rate: 1, requirement: { period: 'month', metIn: [] } }),
    rule({ id: 'chosen', rate: 1, planId: 'A' }),
    rule({ id: 'other', rate: 1, planId: 'B' }),
  ];
  const switched = card({ rules, planPolicy: 'daily', planSwitches: [{ from: '2026-10-01', planId: 'A' }] });
  const active = rules.filter((item) => isRuleActive(item, switched, '2026-10-05'));
  expect(active.map(({ id }) => id)).toEqual(['plain', 'chosen']);
});

describe('rulesForChannel', () => {
  it('lists active rules for the channel or its category, best first', () => {
    const rules = [
      rule({ id: 'anywhere', rate: 1 }),
      rule({ id: 'category', rate: 5, match: { categoryIds: ['shopping'] } }),
      rule({ id: 'channel', rate: 3, match: { channelIds: ['store'] } }),
      rule({ id: 'elsewhere', rate: 9, match: { channelIds: ['other'] } }),
      rule({ id: 'excluded', rate: 9, match: { excludedCategoryIds: ['shopping'] } }),
      rule({ id: 'ended', rate: 9, endDate: '2026-10-04' }),
      rule({ id: 'future', rate: 9, startDate: '2026-10-06' }),
      rule({ id: 'unmet', rate: 9, requirement: { period: 'campaign', metIn: [] } }),
    ];
    const found = rulesForChannel(card({ rules }), { id: 'store', categoryId: 'shopping' }, '2026-10-05');
    expect(found.map(({ id }) => id)).toEqual(['category', 'channel', 'anywhere']);
  });
});
