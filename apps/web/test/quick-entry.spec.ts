import type { Card, Channel, PaymentTool } from '@kiiro/core';
import { describe, expect, it } from 'vitest';
import { parseQuickEntry } from '../src/features/record/quick-entry.js';

const vocabulary = {
  cards: [{ id: 'card', name: '晴空現金卡' }] as Card[],
  channels: [{ id: 'store', name: '街角超商' }] as Channel[],
  tools: [
    { id: 'line-pay', name: 'LINE Pay' },
    { id: 'cash', name: '現金' },
  ] as PaymentTool[],
};
const parse = (text: string) => parseQuickEntry(text, vocabulary, '2026-10-05');

describe('parseQuickEntry', () => {
  it('recognises amount, channel, payment tool, card and date', () => {
    expect(parse('昨天 1,185元 街角 line 晴空')).toEqual({
      amount: 1185,
      channelId: 'store',
      paymentToolId: 'line-pay',
      cardId: 'card',
      date: '2026-10-04',
    });
  });

  it('prefers exact names and keeps everything else as a note', () => {
    expect(parse('80 現金 兩杯 7 咖啡')).toEqual({ amount: 80, paymentToolId: 'cash', note: '兩杯 7 咖啡' });
    expect(parse('  ')).toEqual({});
  });
});
