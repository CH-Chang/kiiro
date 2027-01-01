import { ledgerPeriodOf, previousLedgerPeriod, type Category, type Ledger, type LedgerEntry } from '@kiiro/core';
import { formatAmount } from '../../shared/format.js';

export function recentPeriods(today: string, ledger: Pick<Ledger, 'statementDay' | 'closings'>, count = 24): string[] {
  const keys = [ledgerPeriodOf(today, ledger)];
  while (keys.length < count) keys.push(previousLedgerPeriod(keys[keys.length - 1], ledger));
  return keys;
}

export interface Group {
  key: string;
  name: string;
  bankCode?: string;
  detail?: string;
}

export interface GroupTotal extends Group {
  count: number;
  amount: number;
  reward: number;
  net: number;
}

export function totalBy(entries: LedgerEntry[], groupOf: (entry: LedgerEntry) => Group): GroupTotal[] {
  const totals = new Map<string, GroupTotal>();
  for (const entry of entries) {
    const group = groupOf(entry);
    const total = totals.get(group.key) ?? { ...group, count: 0, amount: 0, reward: 0, net: 0 };
    total.count += 1;
    total.amount += entry.amount;
    total.reward += entry.reward;
    total.net += entry.net;
    totals.set(group.key, total);
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount);
}

const withoutCard: Group = { key: '', name: '未指定卡片或帳戶' };

export const bankOf = ({ card }: LedgerEntry): Group =>
  card ? { key: card.bankName, name: card.bankName, bankCode: card.bankCode } : withoutCard;

export const cardOf = ({ userId, card }: LedgerEntry): Group =>
  card ? { key: [userId, card.bankName, card.name].join('\n'), name: card.name, bankCode: card.bankCode, detail: card.bankName } : withoutCard;

export const toolOf = ({ paymentName }: LedgerEntry): Group => {
  const [name] = paymentName.split(' · ');
  return { key: name, name };
};

export function totalByCategory(entries: LedgerEntry[], categories: readonly Category[]): GroupTotal[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const find = (id: string | null) => byId.get(id ?? '');
  const topOf = ({ categoryId }: LedgerEntry): Group => {
    const category = find(categoryId);
    const top = find(category?.parentId ?? null) ?? category;
    const name = top?.name ?? (categoryId ? '其他類別' : '未分類');
    return { key: top?.id ?? name, name };
  };
  const nested = entries.filter(({ categoryId }) => find(find(categoryId)?.parentId ?? null));
  const subtotals = totalBy(nested, ({ categoryId }) => ({ key: categoryId!, name: find(categoryId)!.name }));
  return totalBy(entries, topOf).map((total) => {
    const parts = subtotals.filter(({ key }) => find(key)?.parentId === total.key);
    return parts.length ? { ...total, detail: parts.map(({ name, amount }) => `${name} $${formatAmount(amount)}`).join('、') } : total;
  });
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
