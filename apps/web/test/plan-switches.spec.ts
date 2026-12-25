import { expect, it } from 'vitest';
import { paintPlan, planOn, setMonthPlan, startPlan } from '../src/features/cards/plan-switches.js';

const switches = [
  { planId: 'A', from: '2026-12-01' },
  { planId: 'B', from: '2026-12-20' },
];
const timeline = (changes: typeof switches) => changes.map(({ planId, from }) => `${from.slice(5)} ${planId}`);

it('starts a plan that lasts until the next switch', () => {
  expect(timeline(startPlan(switches, 'C', '2026-12-10'))).toEqual(['12-01 A', '12-10 C', '12-20 B']);
  expect(timeline(startPlan(switches, 'B', '2026-12-10'))).toEqual(['12-01 A', '12-10 B']);
  expect(timeline(startPlan(switches, 'C', '2026-12-20'))).toEqual(['12-01 A', '12-20 C']);
});

it('paints a range and resumes what was used after it', () => {
  expect(timeline(paintPlan(switches, 'C', '2026-12-05', '2026-12-08'))).toEqual(['12-01 A', '12-05 C', '12-09 A', '12-20 B']);
  expect(timeline(paintPlan(switches, 'C', '2026-12-18', '2026-12-22'))).toEqual(['12-01 A', '12-18 C', '12-23 B']);
  expect(timeline(paintPlan(switches, 'C', '2026-12-15', '2026-12-19'))).toEqual(['12-01 A', '12-15 C', '12-20 B']);
  expect(timeline(paintPlan(switches, 'A', '2026-12-18', '2026-12-22'))).toEqual(['12-01 A', '12-23 B']);
  expect(timeline(paintPlan([], 'C', '2026-12-18', '2026-12-22'))).toEqual(['12-18 C']);
});

it('replaces the switches of one month', () => {
  expect(timeline(setMonthPlan(switches, 'C', '2026-12'))).toEqual(['12-01 C']);
  expect(planOn(setMonthPlan(switches, 'A', '2027-01'), '2027-01-31')).toBe('A');
  expect(planOn(switches, '2026-11-30')).toBeUndefined();
});
