import { describe, it, expect } from 'vitest';
import { calculateBillingCycleKey } from './cycle.js';

describe('calculateBillingCycleKey', () => {
  it('should return current month key when transaction day is <= statementDay', () => {
    // 2026-09-08 <= 10 -> cycle ends on 2026-09-10
    expect(calculateBillingCycleKey('2026-09-08', 10)).toBe('2026-09-10');
  });

  it('should return next month key when transaction day is > statementDay', () => {
    // 2026-09-15 > 10 -> cycle ends on 2026-10-10
    expect(calculateBillingCycleKey('2026-09-15', 10)).toBe('2026-10-10');
  });

  it('should handle year rollover when transaction in December is > statementDay', () => {
    expect(calculateBillingCycleKey('2026-12-20', 10)).toBe('2027-01-10');
  });
});
