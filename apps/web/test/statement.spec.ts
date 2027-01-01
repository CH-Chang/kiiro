import type { CardInput, LedgerEntry, RewardRule } from '@kiiro/core';
import { describe, expect, it } from 'vitest';
import { applyRule } from '../src/features/cards/apply-rule.js';
import { bankOf, cardOf, recentPeriods, toCsv, toolOf, totalBy, totalByCategory } from '../src/features/ledgers/statement.js';

describe('recentPeriods', () => {
  it('walks back without gaps around short months', () => {
    expect(recentPeriods('2027-03-31', { statementDay: 31, closings: [] }, 3)).toEqual(['2027-03-31', '2027-02-28', '2027-01-31']);
    expect(recentPeriods('2027-01-15', { statementDay: null, closings: [] }, 2)).toEqual(['2027-01', '2026-12']);
  });
});

describe('totalBy', () => {
  const entry = (amount: number, paymentName: string, card?: LedgerEntry['card']) =>
    ({ amount, reward: amount / 100, net: amount * 0.99 + 2, paymentName, card }) as LedgerEntry;
  const rose = { bankCode: '812', bankName: '台新銀行', name: '玫瑰卡' };
  const entries = [
    entry(100, 'LINE Pay · 台新銀行 玫瑰卡', rose),
    entry(300, '實體信用卡 · 台新銀行 太陽卡', { ...rose, name: '太陽卡' }),
    entry(50, '現金'),
    entry(200, 'LINE Pay · 台新銀行 玫瑰卡', rose),
  ];
  const summary = (groupOf: Parameters<typeof totalBy>[1]) =>
    totalBy(entries, groupOf).map(({ name, count, amount, reward, net }) => [name, count, amount, reward, net]);

  it('totals the same purchases by bank, card and payment tool', () => {
    expect(summary(bankOf)).toEqual([['台新銀行', 3, 600, 6, 600], ['未指定卡片或帳戶', 1, 50, 0.5, 51.5]]);
    expect(summary(cardOf)).toEqual([['玫瑰卡', 2, 300, 3, 301], ['太陽卡', 1, 300, 3, 299], ['未指定卡片或帳戶', 1, 50, 0.5, 51.5]]);
    expect(summary(toolOf)).toEqual([['LINE Pay', 2, 300, 3, 301], ['實體信用卡', 1, 300, 3, 299], ['現金', 1, 50, 0.5, 51.5]]);
  });
});

it('rolls subcategories up into their parent and lists them', () => {
  const category = (id: string, name: string, parentId: string | null = null) => ({ id, userId: '', name, icon: 'tag', color: 'stone', parentId });
  const categories = [category('dining', '餐飲'), category('drinks', '飲料', 'dining'), category('general', '日常')];
  const entry = (categoryId: string | null, amount: number) => ({ categoryId, amount, reward: 0, net: amount }) as LedgerEntry;
  const entries = [entry('dining', 300), entry('drinks', 120), entry('general', 50), entry(null, 10), entry('deleted', 5)];
  expect(totalByCategory(entries, categories).map(({ name, amount, detail }) => [name, amount, detail])).toEqual([
    ['餐飲', 420, '飲料 $120'], ['日常', 50, undefined], ['未分類', 10, undefined], ['其他類別', 5, undefined],
  ]);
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
