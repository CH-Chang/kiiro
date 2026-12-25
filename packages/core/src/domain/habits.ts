import { addDays, daysBetween, todayInTaipei, weekdayOf, type IsoDate } from './calendar.js';
import type { Transaction } from './entities.js';

export interface PurchaseSuggestion {
  channelId: string | null;
  channelName: string;
  note: string;
  amount: number;
  cardId: string | null;
  paymentToolId: string;
  days: number;
}

export const habitWindow = 56;

const halfLife = 28;
const nearbyMinutes = 90;
const minimumDays = 3;
const minimumLikelihood = 0.5;
const taipeiOffset = 8 * 3_600_000;

const minuteOfDay = (instant: number) => Math.floor(((instant + taipeiOffset) % 86_400_000) / 60_000);

const isNearby = (a: number, b: number) => {
  const gap = Math.abs(a - b);
  return Math.min(gap, 1440 - gap) <= nearbyMinutes;
};

const isWeekend = (date: IsoDate) => weekdayOf(date) % 6 === 0;

const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];

function likelihood(hits: ReadonlySet<IsoDate>, today: IsoDate, isSimilar: (date: IsoDate) => boolean) {
  const first = [...hits].reduce((a, b) => (a < b ? a : b));
  let hit = 0;
  let total = 0;
  for (let date = first; date < today; date = addDays(date, 1)) {
    if (!isSimilar(date)) continue;
    const weight = 0.5 ** (daysBetween(date, today) / halfLife);
    total += weight;
    if (hits.has(date)) hit += weight;
  }
  return total ? hit / total : 0;
}

function commonNote(items: Transaction[]) {
  const counts = new Map<string, number>();
  for (const { note } of items) counts.set(note, (counts.get(note) ?? 0) + 1);
  const [note, count] = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a));
  return count * 2 >= items.length ? note : '';
}

export function suggestPurchases(history: Transaction[], now: Date): PurchaseSuggestion[] {
  const today = todayInTaipei(now);
  const minute = minuteOfDay(now.getTime());
  const oldest = addDays(today, -habitWindow);
  const groups = new Map<string, Transaction[]>();
  for (const item of history) {
    const key = item.channelId ?? item.note;
    const recordedAt = new Date(item.createdAt);
    if (!key || item.date < oldest || todayInTaipei(recordedAt) !== item.date) continue;
    if (!isNearby(minuteOfDay(recordedAt.getTime()), minute)) continue;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }

  const suggestions: { likelihood: number; suggestion: PurchaseSuggestion }[] = [];
  for (const items of groups.values()) {
    const hits = new Set(items.map((item) => item.date));
    if (hits.has(today)) continue;
    const similar = [
      (date: IsoDate) => weekdayOf(date) === weekdayOf(today),
      (date: IsoDate) => isWeekend(date) === isWeekend(today),
    ].map((isSimilar) => ({
      days: [...hits].filter(isSimilar).length,
      likelihood: likelihood(hits, today, isSimilar),
    }));
    const [best] = similar
      .filter((item) => item.days >= minimumDays && item.likelihood >= minimumLikelihood)
      .sort((a, b) => b.likelihood - a.likelihood);
    if (!best) continue;
    const recent = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    const { channelId, channelName, cardId, paymentToolId } = recent[0];
    suggestions.push({
      likelihood: best.likelihood,
      suggestion: {
        channelId,
        channelName,
        cardId,
        paymentToolId,
        note: commonNote(recent),
        amount: median(recent.map((item) => item.amount)),
        days: best.days,
      },
    });
  }
  return suggestions
    .sort((a, b) => b.likelihood - a.likelihood || b.suggestion.days - a.suggestion.days)
    .slice(0, 3)
    .map(({ suggestion }) => suggestion);
}
