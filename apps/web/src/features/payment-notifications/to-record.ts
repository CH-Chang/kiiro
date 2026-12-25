import type { Channel } from '@kiiro/core';
import type { DetectedPayment } from '../../platform/native-plugins.js';
import type { CardSecrets } from '../cards/card-secrets.js';
import type { RecordSearch } from '../record/quick-entry.js';

interface Known {
  channels: Channel[];
  lastFourByCard: Map<string, string>;
}

const compact = (text: string) => text.toLowerCase().replace(/\s/g, '');
const taipeiDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' });

export const lastFourOf = (secrets: Map<string, CardSecrets> = new Map()) =>
  new Map([...secrets].flatMap(([id, { lastFour }]) => (lastFour ? [[id, lastFour] as const] : [])));

export function toRecordSearch(payment: DetectedPayment, { channels, lastFourByCard }: Known): RecordSearch {
  const text = compact(`${payment.item} ${payment.text}`);
  const channel = channels
    .filter((item) => text.includes(compact(item.name)))
    .sort((a, b) => b.name.length - a.name.length)[0];
  const card = [...lastFourByCard].find(([, lastFour]) => new RegExp(`(?<!\\d)${lastFour}(?!\\d)`).test(payment.text));
  return {
    amount: payment.amount,
    date: taipeiDate.format(payment.postedAt),
    paymentToolId: payment.paymentToolId,
    note: payment.item && payment.item !== channel?.name ? payment.item : undefined,
    channelId: channel?.id,
    cardId: card?.[0],
  };
}
