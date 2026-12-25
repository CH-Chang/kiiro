import { expect, it } from 'vitest';
import { digitAt, replaceDigit } from '../src/features/record/amount-digits.js';

it('reads and replaces one digit of the amount', () => {
  expect([0, 1, 2, 3].map((place) => digitAt('1280', place))).toEqual([0, 8, 2, 1]);
  expect(replaceDigit('1280', 2, 5)).toBe('1580');
  expect(replaceDigit('', 3, 2)).toBe('2000');
  expect(replaceDigit('2000', 3, 0)).toBe('');
  expect(replaceDigit('99.5', 0, 1)).toBe('91');
});
