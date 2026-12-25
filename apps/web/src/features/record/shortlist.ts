import { daysBetween, rulesForChannel, weekdayOf, type Card, type Channel, type LedgerEntry, type RewardQuote } from '@kiiro/core';

export const historyDays = 56;
const halfLife = 28;
const sameWeekday = 1.5;
const sameChannel = 3;

const descending = <T,>(items: readonly T[], ...scores: ((item: T) => number)[]) =>
  items
    .map((item) => ({ item, scores: scores.map((score) => score(item)) }))
    .sort((a, b) => b.scores.map((score, index) => score - a.scores[index]).find(Boolean) ?? 0)
    .map(({ item }) => item);

function tally(entries: LedgerEntry[], today: string, keyOf: (entry: LedgerEntry) => string | undefined, bonus = (_: LedgerEntry) => 1) {
  const totals = new Map<string, number>();
  for (const entry of entries) {
    const key = keyOf(entry);
    if (!key) continue;
    const recency = 0.5 ** (daysBetween(entry.date, today) / halfLife);
    const weekday = weekdayOf(entry.date) === weekdayOf(today) ? sameWeekday : 1;
    totals.set(key, (totals.get(key) ?? 0) + recency * weekday * bonus(entry));
  }
  return totals;
}

export function rankChannels(channels: Channel[], entries: LedgerEntry[], nearby: Channel[], cards: Card[], today: string): Channel[] {
  const visits = tally(entries, today, (entry) => entry.channelName);
  const bestRate = (channel: Channel) =>
    Math.max(
      0,
      ...cards
        .flatMap((card) => rulesForChannel(card, channel, today))
        .filter((rule) => rule.match.channelIds?.includes(channel.id))
        .map((rule) => rule.rate * rule.unitValue),
    );
  return descending(
    channels,
    (channel) => (nearby.includes(channel) ? nearby.length - nearby.indexOf(channel) : 0),
    (channel) => visits.get(channel.name) ?? 0,
    bestRate,
  );
}

const cardKey = ({ bankName, name }: Pick<Card, 'bankName' | 'name'>) => `${bankName}\n${name}`;

export const savedBy = (quote?: RewardQuote) => quote?.lines.reduce((sum, line) => sum + line.amount, 0) ?? 0;

export function rankCards(cards: Card[], quotes: RewardQuote[], entries: LedgerEntry[], channelName: string | undefined, today: string): Card[] {
  const quoteOf = new Map(quotes.map((quote) => [quote.cardId, quote]));
  const uses = tally(
    entries,
    today,
    ({ card }) => card && cardKey(card),
    (entry) => (entry.channelName === channelName ? sameChannel : 1),
  );
  return descending(
    cards,
    ({ id }) => savedBy(quoteOf.get(id)) - (quoteOf.get(id)?.fee ?? 0),
    (card) => uses.get(cardKey(card)) ?? 0,
  );
}

export function shortlist<T extends { id: string }>(ranked: T[], selectedId: string | null, limit: number): T[] {
  const top = ranked.slice(0, limit);
  const selected = ranked.find((item) => item.id === selectedId);
  return !selected || top.includes(selected) ? top : [selected, ...top.slice(0, -1)];
}
