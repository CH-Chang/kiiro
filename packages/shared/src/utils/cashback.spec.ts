import { describe, it, expect } from 'vitest';
import { calculateCashback } from './cashback.js';

describe('calculateCashback', () => {
  it('should calculate uncapped cashback accurately', () => {
    const res = calculateCashback(1000, 3.8);
    expect(res.cashback).toBe(38);
    expect(res.netAmount).toBe(962);
  });

  it('should cap cashback when remaining limit is less than theoretical cashback', () => {
    // maxCap 300, used 280 -> remaining 20, theoretical 38 -> capped at 20
    const res = calculateCashback(1000, 3.8, 280, 300);
    expect(res.cashback).toBe(20);
    expect(res.netAmount).toBe(980);
  });

  it('should return 0 cashback when cap is already exhausted', () => {
    const res = calculateCashback(1000, 3.8, 300, 300);
    expect(res.cashback).toBe(0);
    expect(res.netAmount).toBe(1000);
  });
});
