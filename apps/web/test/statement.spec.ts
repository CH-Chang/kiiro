import type { CardInput, RewardRule } from '@kiiro/core';
import { describe, expect, it } from 'vitest';
import { applyRule } from '../src/features/cards/apply-rule.js';
import { recentPeriods, toCsv } from '../src/features/ledgers/statement.js';

describe('recentPeriods', () => {
  it('walks back without gaps around short months', () => {
    expect(recentPeriods('2027-03-31', 31, 3)).toEqual(['2027-03-31', '2027-02-28', '2027-01-31']);
    expect(recentPeriods('2027-01-15', null, 2)).toEqual(['2027-01', '2026-12']);
  });
});

describe('toCsv', () => {
  it('neutralises formulas and escapes quotes', () => {
    const entry = {
      id: '1',
      userId: 'u',
      date: '2026-10-01',
      amount: 10,
      fee: 0,
      reward: 1,
      net: 9,
      channelName: '=HYPERLINK("x")',
      categoryId: null,
      paymentName: 'Cash',
      note: 'a "b"',
    };
    expect(toCsv([entry]).split('\r\n')[1]).toBe(`"2026-10-01","'=HYPERLINK(""x"")","a ""b""","Cash","10","0","1","9"`);
  });
});

describe('applyRule', () => {
  const rule = (id: string, capId?: string): RewardRule => ({ id, name: id, rate: 1, stackGroup: 'bonus', unit: 'cash', unitValue: 1, match: {}, capId });
  const cap = { id: 'cap', limit: 100, basis: 'reward' as const, period: 'month' as const };
  const card = { rules: [rule('a', 'cap'), rule('b', 'cap')], caps: [cap] } as unknown as CardInput;

  it('keeps a shared cap until its last rule is gone', () => {
    const one = applyRule(card, null, 'a');
    expect(one.caps).toEqual([cap]);
    expect(applyRule(one, null, 'b').caps).toEqual([]);
  });

  it('edits in place', () => {
    const edited = applyRule(card, { ...rule('a'), rate: 9 }, 'a', { ...cap, limit: 50 });
    expect(edited.rules.map((item) => [item.id, item.rate])).toEqual([['a', 9], ['b', 1]]);
    expect(edited.caps[0].limit).toBe(50);
  });
});
