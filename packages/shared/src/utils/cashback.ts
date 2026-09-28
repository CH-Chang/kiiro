export interface CashbackResult {
  cashback: number;
  netAmount: number;
}

/**
 * 計算信用卡回饋折抵與上限截斷
 * @param amount 原始消費金額
 * @param rate 回饋百分比 (例如 3.8 代表 3.8%)
 * @param usedCap 當期該規則已發放之累積回饋 (預設 0)
 * @param maxCap 每期加碼回饋上限金額 (若無上限則為 undefined)
 */
export function calculateCashback(
  amount: number,
  rate: number,
  usedCap: number = 0,
  maxCap?: number
): CashbackResult {
  if (amount <= 0 || rate <= 0) {
    return { cashback: 0, netAmount: Math.max(0, amount) };
  }

  const theoreticalCashback = Math.round((amount * rate) / 100);

  if (maxCap === undefined || maxCap === null) {
    const netAmount = Math.max(0, amount - theoreticalCashback);
    return { cashback: theoreticalCashback, netAmount };
  }

  const remainingCap = Math.max(0, maxCap - usedCap);
  const actualCashback = Math.min(theoreticalCashback, remainingCap);
  const netAmount = Math.max(0, amount - actualCashback);

  return { cashback: actualCashback, netAmount };
}
