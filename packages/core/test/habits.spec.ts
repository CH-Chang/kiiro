import { expect, it } from 'vitest';
import { addDays, suggestPurchases, weekdayOf, type Transaction } from '../src/index.js';

const monday = '2026-10-05';
const at = (date: string, time = '12:10') => new Date(`${date}T${time}:00+08:00`);

const buy = (date: string, overrides: Partial<Transaction> = {}, time?: string): Transaction => ({
  id: `${date}-${overrides.channelId ?? ''}`, userId: 'u', cardId: 'card', paymentToolId: 'line-pay', channelId: 'store',
  categoryId: null, channelName: '街角超商', paymentName: 'LINE Pay', amount: 120, overseas: false, fee: 0, date,
  note: '午餐', rewards: [], createdAt: at(date, time).toISOString(), ...overrides,
});
const mondays = [7, 14, 21].map((days) => addDays(monday, -days));
const workdays = Array.from({ length: 14 }, (_, index) => addDays(monday, -index - 1)).filter((date) => weekdayOf(date) % 6);

it('suggests a weekly purchase only on the same weekday around the same time', () => {
  const history = mondays.map((date, index) => buy(date, { amount: [120, 90, 500][index] }));
  expect(suggestPurchases(history, at(monday, '12:40'))).toEqual([
    { channelId: 'store', channelName: '街角超商', note: '午餐', amount: 120, cardId: 'card', paymentToolId: 'line-pay', days: 3 },
  ]);
  expect(suggestPurchases(history, at(addDays(monday, 1)))).toEqual([]);
  expect(suggestPurchases(history, at(monday, '18:00'))).toEqual([]);
});

it('suggests a workday purchase on any workday but not on weekends', () => {
  const history = workdays.map((date) => buy(date));
  expect(suggestPurchases(history, at(addDays(monday, 2)))).toHaveLength(1);
  expect(suggestPurchases(history, at(addDays(monday, 5)))).toEqual([]);
});

it('stays quiet for rare, already recorded, old and backfilled purchases', () => {
  const now = at(monday);
  expect(suggestPurchases(mondays.slice(1).map((date) => buy(date)), now)).toEqual([]);
  expect(suggestPurchases([...mondays, monday].map((date) => buy(date)), now)).toEqual([]);
  expect(suggestPurchases([70, 77, 84].map((days) => buy(addDays(monday, -days))), now)).toEqual([]);
  expect(suggestPurchases(mondays.map((date) => buy(date, { createdAt: at(monday).toISOString() })), now)).toEqual([]);
});

it('matches times across midnight and puts the most regular habit first', () => {
  const history = [
    ...mondays.map((date) => buy(date, {}, '23:50')),
    ...mondays.slice(0, 3).map((date) => buy(date, { channelId: 'taxi', note: '' }, '23:30')),
    buy(addDays(monday, -28), { channelId: 'taxi' }, '10:00'),
    ...[35, 42].map((days) => buy(addDays(monday, -days), {}, '23:30')),
  ];
  expect(suggestPurchases(history, at(monday, '23:20')).map((item) => item.channelId)).toEqual(['taxi', 'store']);
});
