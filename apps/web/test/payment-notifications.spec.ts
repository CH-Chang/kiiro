import type { Channel } from '@kiiro/core';
import { expect, it } from 'vitest';
import { matchPayment } from '../src/features/payment-notifications/match-payment.js';
import { defaultPatterns, presetRules } from '../src/features/payment-notifications/presets.js';
import { toRecordSearch } from '../src/features/payment-notifications/to-record.js';
import texts from './payment-texts.json';

const known = {
  channels: [
    { id: 'short', name: '街角' },
    { id: 'store', name: '街角超商' },
  ] as Channel[],
  lastFourByCard: new Map([['card', '1234']]),
};
const payment = { amount: 185, item: '', paymentToolId: 'line-pay', postedAt: Date.parse('2026-10-05T16:30:00Z') };

it('fills in the channel, card and local date from a payment notification', () => {
  expect(toRecordSearch({ ...payment, text: '付款完成 街角 超商 卡號末四碼1234 NT$185' }, known)).toEqual({
    amount: 185,
    date: '2026-10-06',
    paymentToolId: 'line-pay',
    note: undefined,
    channelId: 'store',
    cardId: 'card',
  });
});

it('does not mistake part of a longer number for a card and keeps an unknown store as the note', () => {
  expect(toRecordSearch({ ...payment, item: '小吃店', text: '訂單 991234 付款完成' }, known)).toMatchObject({
    note: '小吃店',
    channelId: undefined,
    cardId: undefined,
  });
});

it.each(texts)('reads $text', ({ text, ...expected }) => {
  expect(matchPayment(defaultPatterns, text)).toEqual(expected);
});

it('only accepts LINE messages about LINE Pay', () => {
  const line = presetRules.find((rule) => rule.id === 'line')!;
  expect(matchPayment(line, 'LINE Pay\n付款完成 NT$185')).toMatchObject({ amount: 185 });
  expect(matchPayment(line, '小明\n晚餐付款 300 元')).toEqual({ status: 'not-included' });
});

it('falls back to the whole match and names the invalid pattern', () => {
  expect(matchPayment({ ...defaultPatterns, amountPattern: '\\d+', itemPattern: '便當' }, '付款 90 便當')).toMatchObject({
    amount: 90,
    item: '便當',
  });
  expect(() => matchPayment({ ...defaultPatterns, amountPattern: '(' }, '付款')).toThrow('金額正則格式不正確');
});
