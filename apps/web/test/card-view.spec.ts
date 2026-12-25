import type { Card } from '@kiiro/core';
import { expect, it } from 'vitest';
import { allCards, viewCards, type CardView } from '../src/features/cards/card-view.js';

const card = (id: string, bankName: string, statementDay: number) => ({ id, bankName, name: id, statementDay }) as Card;
const cards = [card('late', '乙', 5), card('soon', '甲', 20), card('blank', '甲', 10), card('expired', '乙', 1)];
const secrets = new Map(
  Object.entries({ late: '12/28', soon: '02/27', expired: '10/26' }).map(([id, expiry]) => [id, { lastFour: '', expiry }]),
);
const ids = (view: Partial<CardView>) => viewCards(cards, secrets, { ...allCards, ...view }, '2026-12-25').map(({ id }) => id);

it('filters my cards by bank and expiry', () => {
  expect(ids({ bank: '乙' }).sort()).toEqual(['expired', 'late']);
  expect(ids({ expiry: '90' })).toEqual(['soon']);
  expect(ids({ expiry: 'expired' })).toEqual(['expired']);
  expect(ids({ expiry: 'unknown' })).toEqual(['blank']);
  expect(ids({ bank: '乙', expiry: '90' })).toEqual([]);
});

it('sorts my cards and puts unknown expiry dates last', () => {
  expect(ids({ order: 'expiry' })).toEqual(['expired', 'soon', 'late', 'blank']);
  expect(ids({ order: 'statement' })).toEqual(['expired', 'late', 'blank', 'soon']);
});
