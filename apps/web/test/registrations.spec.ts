import type { Card, RewardRule } from '@kiiro/core';
import { expect, it } from 'vitest';
import { pendingRegistrations, upcomingReminders } from '../src/features/registration/registrations.js';

const cardWith = (rule: Partial<RewardRule>) => [{ id: 'c', name: '卡', statementDay: 10, rules: [{ id: 'r', name: '活動', ...rule }] } as Card];
const dates = (rule: Partial<RewardRule>, today: string) => upcomingReminders(cardWith(rule), today).map(({ date }) => date);

it('lists running activities that are not registered in this period', () => {
  const monthly = { requirement: { period: 'month' as const, metIn: ['2026-11'] } };
  expect(pendingRegistrations(cardWith(monthly), '2026-11-20')).toEqual([]);
  expect(pendingRegistrations(cardWith(monthly), '2026-12-01')).toMatchObject([{ until: '2026-12-31' }]);
  expect(pendingRegistrations(cardWith({ ...monthly, startDate: '2027-01-01' }), '2026-12-01')).toEqual([]);
  expect(pendingRegistrations(cardWith({ ...monthly, endDate: '2026-11-30' }), '2026-12-01')).toEqual([]);
});

it('reminds at the start and near the end of each unregistered period', () => {
  const requirement = { period: 'month' as const, metIn: ['2026-12'] };
  expect(dates({ requirement }, '2026-12-25')).toEqual(['2027-01-01', '2027-01-28', '2027-02-01', '2027-02-25']);
  expect(dates({ requirement, endDate: '2027-01-15' }, '2026-12-25')).toEqual(['2027-01-01', '2027-01-12']);
  expect(dates({ requirement: { period: 'statement', metIn: [] } }, '2026-12-25').slice(0, 2)).toEqual(['2027-01-07', '2027-01-11']);
});

it('keeps the reminder of the current day', () => {
  expect(dates({ requirement: { period: 'month', metIn: [] } }, '2027-01-01')[0]).toBe('2027-01-01');
});

it('reminds once about the start and end of a campaign', () => {
  const requirement = { period: 'campaign' as const, metIn: [] };
  expect(dates({ requirement, startDate: '2027-01-05', endDate: '2027-03-31' }, '2026-12-25')).toEqual(['2027-01-05', '2027-03-28']);
  expect(dates({ requirement }, '2026-12-25')).toEqual(['2026-12-25']);
  expect(dates({ requirement: { ...requirement, metIn: ['campaign'] }, endDate: '2027-03-31' }, '2026-12-25')).toEqual([]);
});

it('combines the activities of one day into one notification', () => {
  const [card] = cardWith({ requirement: { period: 'month', metIn: ['2026-12'] } });
  const [first] = upcomingReminders([card, { ...card, id: 'd', name: '另一張卡' }], '2026-12-25');
  expect(first).toMatchObject({ title: '2 個活動可以登錄了', body: '卡 活動、另一張卡 活動' });
});
