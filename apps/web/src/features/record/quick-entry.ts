import { addDays, type Card, type Channel, type PaymentTool } from '@kiiro/core';

export interface RecordSearch {
  id?: string;
  date?: string;
  amount?: number;
  note?: string;
  cardId?: string;
  channelId?: string;
  paymentToolId?: string;
}

interface Vocabulary {
  cards: Card[];
  channels: Channel[];
  tools: PaymentTool[];
}

const amountPattern = /^\$?(\d[\d,]*(?:\.\d{1,2})?)元?$/;
const daysAgo: Record<string, number> = { 今天: 0, 昨天: -1, 前天: -2 };

const matching = <T extends { name: string }>(items: T[], word: string) => {
  const names = items.map((item) => ({ item, name: item.name.toLowerCase().replaceAll(' ', '') }));
  return (names.find(({ name }) => name === word) ?? names.find(({ name }) => word.length > 1 && name.includes(word)))?.item;
};

export function parseQuickEntry(text: string, { cards, channels, tools }: Vocabulary, today: string): RecordSearch {
  const result: RecordSearch = {};
  const rest: string[] = [];
  for (const raw of text.trim().split(/\s+/).filter(Boolean)) {
    const word = raw.toLowerCase();
    const amount = result.amount === undefined && amountPattern.exec(word)?.[1];
    if (amount) {
      result.amount = Number(amount.replaceAll(',', ''));
      continue;
    }
    if (word in daysAgo) {
      result.date = addDays(today, daysAgo[word]);
      continue;
    }
    const channel = !result.channelId && matching(channels, word);
    const tool = !channel && !result.paymentToolId && matching(tools, word);
    const card = !channel && !tool && !result.cardId && matching(cards, word);
    if (channel) result.channelId = channel.id;
    else if (tool) result.paymentToolId = tool.id;
    else if (card) result.cardId = card.id;
    else rest.push(raw);
  }
  if (rest.length) result.note = rest.join(' ');
  return result;
}
