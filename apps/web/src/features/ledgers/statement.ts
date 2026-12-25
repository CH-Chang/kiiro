import { addDays, periodKey, periodRange, type LedgerEntry } from '@kiiro/core';

export function recentPeriods(today: string, statementDay: number | null, count = 24): string[] {
  const keys: string[] = [];
  let date = today;
  while (keys.length < count) {
    const key = periodKey(date, statementDay);
    keys.push(key);
    date = addDays(periodRange(key, statementDay).from, -1);
  }
  return keys;
}

const escapeCell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return `"${text.replaceAll('"', '""')}"`;
};

export const toCsv = (entries: LedgerEntry[]) =>
  [
    ['日期', '通路', '備註', '付款方式', '原價', '海外手續費', '回饋', '實付'],
    ...entries.map((entry) => [
      entry.date,
      entry.channelName,
      entry.note,
      entry.paymentName,
      entry.amount,
      entry.fee,
      entry.reward,
      entry.net,
    ]),
  ]
    .map((row) => row.map(escapeCell).join(','))
    .join('\r\n');
