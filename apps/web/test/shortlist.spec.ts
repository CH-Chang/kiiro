import type { Card, Channel, LedgerEntry, RewardQuote } from '@kiiro/core';
import { expect, it } from 'vitest';
import { rankCards, rankChannels, shortlist } from '../src/features/record/shortlist.js';

const today = '2026-12-25';
const channels = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, categoryId: 'dining' })) as Channel[];
const rule = { id: 'r', rate: 5, unit: 'cash', unitValue: 1, stackGroup: 'bonus', match: { channelIds: ['c'] } };
const terms = { rounding: 'round', planPolicy: 'daily', planSwitches: [], caps: [] };
const cards = [
  { id: 'one', bankName: '甲', name: '卡一', ...terms, rules: [rule] },
  { id: 'two', bankName: '乙', name: '卡二', ...terms, rules: [] },
  { id: 'three', bankName: '丙', name: '卡三', ...terms, rules: [] },
] as unknown as Card[];
const entry = (channelName: string, date: string, card?: Card) => ({ channelName, date, card }) as LedgerEntry;
const ids = (items: { id: string }[]) => items.map(({ id }) => id).join('');

it('puts nearby channels first, then habits, then channels with extra rewards', () => {
  expect(ids(rankChannels(channels, [], [], cards, today))).toBe('cabd');
  const entries = [entry('b', '2026-12-20'), entry('b', '2026-12-21'), entry('a', '2026-12-22')];
  expect(ids(rankChannels(channels, entries, [], cards, today))).toBe('bacd');
  expect(ids(rankChannels(channels, entries, [channels[3]], cards, today))).toBe('dbac');
});

it('favours recent visits over old ones', () => {
  const entries = [entry('a', '2026-10-31'), entry('a', '2026-11-01'), entry('b', '2026-12-23')];
  expect(ids(rankChannels(channels, entries, [], [], today))).toBe('bacd');
});

it('ranks cards by what they save after fees, then by use at the same channel', () => {
  const quote = (cardId: string, amount: number, fee = 0) => ({ cardId, lines: [{ amount }], fee, net: 0 }) as unknown as RewardQuote;
  const entries = [entry('a', '2026-12-20', cards[1]), entry('a', '2026-12-21', cards[1]), entry('b', '2026-12-21', cards[2])];
  expect(rankCards(cards, [quote('three', 30, 25), quote('one', 10)], [], 'b', today)[0].id).toBe('one');
  expect(rankCards(cards, [], entries, undefined, today)[0].id).toBe('two');
  expect(rankCards(cards, [], entries, 'b', today)[0].id).toBe('three');
});

it('always keeps the selected item in the list', () => {
  expect(ids(shortlist(channels, 'd', 2))).toBe('da');
  expect(ids(shortlist(channels, 'b', 2))).toBe('ab');
  expect(ids(shortlist(channels, null, 2))).toBe('ab');
});
