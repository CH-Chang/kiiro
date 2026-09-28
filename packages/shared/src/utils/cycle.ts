/**
 * 根據交易時間與卡片結帳日，演算所屬帳單週期結束日 Key
 * @param date 交易日期 (Date 或 ISO 日期字串，如 "2026-09-08")
 * @param statementDay 每月帳單結帳日 (如 10)
 * @returns 結帳週期代碼，例如 "2026-09-10"
 */
export function calculateBillingCycleKey(date: Date | string, statementDay: number): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = d.getMonth() + 1; // 1-12
  const day = d.getDate();

  let cycleYear = year;
  let cycleMonth = month;

  // 若交易日超過當月結帳日，則歸入次月結帳期
  if (day > statementDay) {
    cycleMonth += 1;
    if (cycleMonth > 12) {
      cycleMonth = 1;
      cycleYear += 1;
    }
  }

  const mm = cycleMonth.toString().padStart(2, '0');
  const dd = statementDay.toString().padStart(2, '0');
  return `${cycleYear}-${mm}-${dd}`;
}

export const calculateCycleKey = calculateBillingCycleKey;
