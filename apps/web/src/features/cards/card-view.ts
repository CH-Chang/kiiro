import { expiryStatus, type Card, type IsoDate } from '@kiiro/core';
import type { CardSecrets } from './card-secrets.js';

export interface CardView {
  bank: string;
  expiry: '' | 'expired' | '90' | '365' | 'unknown';
  order: 'bank' | 'expiry' | 'statement';
}

export const allCards: CardView = { bank: '', expiry: '', order: 'bank' };

const byBank = (a: Card, b: Card) =>
  a.bankName.localeCompare(b.bankName, 'zh-Hant') || a.name.localeCompare(b.name, 'zh-Hant');

export function viewCards(cards: Card[], secrets: Map<string, CardSecrets> | undefined, view: CardView, today: IsoDate) {
  const daysLeft = new Map(
    cards.map(({ id }) => {
      const expiry = secrets?.get(id)?.expiry;
      return [id, expiry ? expiryStatus(expiry, today).daysLeft : Infinity] as const;
    }),
  );
  const matchesExpiry = (days: number) => {
    if (!view.expiry) return true;
    if (view.expiry === 'unknown') return days === Infinity;
    if (view.expiry === 'expired') return days < 0;
    return days >= 0 && days <= Number(view.expiry);
  };
  const compare = {
    bank: byBank,
    expiry: (a: Card, b: Card) => {
      const [left, right] = [daysLeft.get(a.id)!, daysLeft.get(b.id)!];
      return left === right ? byBank(a, b) : left - right;
    },
    statement: (a: Card, b: Card) => a.statementDay - b.statementDay || byBank(a, b),
  }[view.order];
  return cards
    .filter((card) => (!view.bank || card.bankName === view.bank) && matchesExpiry(daysLeft.get(card.id)!))
    .sort(compare);
}
