export interface CashbackResult {
  cashback: number;
  netAmount: number;
  cashbackAmount: number;
  appliedBonusCashback: number;
}

export interface DetailedCashbackParams {
  amount: number;
  baseRate?: number;
  bonusRate?: number;
  bonusCap?: number;
  usedBonusCap?: number;
}

export function calculateCashback(params: DetailedCashbackParams): CashbackResult;
export function calculateCashback(
  amount: number,
  rate: number,
  usedCap?: number,
  maxCap?: number
): CashbackResult;
export function calculateCashback(
  param1: number | DetailedCashbackParams,
  rate?: number,
  usedCap: number = 0,
  maxCap?: number
): CashbackResult {
  if (typeof param1 === 'object') {
    const amount = param1.amount || 0;
    const baseRate = param1.baseRate || 0;
    const bonusRate = param1.bonusRate || 0;
    const bonusCap = param1.bonusCap;
    const usedBonusCap = param1.usedBonusCap || 0;

    if (amount <= 0) {
      return { cashback: 0, cashbackAmount: 0, netAmount: 0, appliedBonusCashback: 0 };
    }

    const baseCashback = Math.round((amount * baseRate) / 100);
    const theoreticalBonus = Math.round((amount * bonusRate) / 100);

    let appliedBonus = theoreticalBonus;
    if (bonusCap !== undefined && bonusCap !== null) {
      const remainingBonusCap = Math.max(0, bonusCap - usedBonusCap);
      appliedBonus = Math.min(theoreticalBonus, remainingBonusCap);
    }

    const totalCashback = baseCashback + appliedBonus;
    const netAmount = Math.max(0, amount - totalCashback);

    return {
      cashback: totalCashback,
      cashbackAmount: totalCashback,
      netAmount,
      appliedBonusCashback: appliedBonus,
    };
  }

  // 原始數字參數版
  const amount = param1;
  const targetRate = rate || 0;

  if (amount <= 0 || targetRate <= 0) {
    return { cashback: 0, cashbackAmount: 0, netAmount: Math.max(0, amount), appliedBonusCashback: 0 };
  }

  const theoreticalCashback = Math.round((amount * targetRate) / 100);

  if (maxCap === undefined || maxCap === null) {
    const netAmount = Math.max(0, amount - theoreticalCashback);
    return {
      cashback: theoreticalCashback,
      cashbackAmount: theoreticalCashback,
      netAmount,
      appliedBonusCashback: theoreticalCashback,
    };
  }

  const remainingCap = Math.max(0, maxCap - usedCap);
  const actualCashback = Math.min(theoreticalCashback, remainingCap);
  const netAmount = Math.max(0, amount - actualCashback);

  return {
    cashback: actualCashback,
    cashbackAmount: actualCashback,
    netAmount,
    appliedBonusCashback: actualCashback,
  };
}
