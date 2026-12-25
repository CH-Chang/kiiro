import type { Card, RewardQuote } from '@kiiro/core';
import { formatAmount } from '../../shared/format.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { BankLogo } from '../cards/BankLogo.js';
import { CardFace } from '../cards/CardFace.js';
import { savedBy } from './shortlist.js';

interface CardPickerProps {
  cards: Card[];
  quotes: RewardQuote[];
  selectedId: string | null;
  onSelect: (cardId: string) => void;
  onClose: () => void;
}

export function CardPicker({ cards, quotes, selectedId, onSelect, onClose }: CardPickerProps) {
  const saved = new Map(quotes.map((quote) => [quote.cardId, savedBy(quote)]));
  const banks = new Map<string, Card[]>();
  for (const card of cards) banks.set(card.bankName, [...(banks.get(card.bankName) ?? []), card]);

  return (
    <Dialog title="挑選卡片" wide onClose={onClose}>
      <div className="space-y-6">
        {[...banks].map(([bank, items]) => (
          <section key={bank}>
            <h3 className="mb-3 flex items-center gap-2 border-b border-line pb-2 font-bold">
              <BankLogo code={items[0].bankCode} />
              {bank}
            </h3>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((card) => (
                <li key={card.id} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={card.id === selectedId}
                    onClick={() => {
                      onSelect(card.id);
                      onClose();
                    }}
                    className="w-full rounded-xl text-left outline-offset-4 outline-marker aria-pressed:outline-3"
                  >
                    <CardFace {...card} />
                    <span className="mt-2 line-clamp-2 text-sm font-medium">{card.name}</span>
                    <span className="block text-sm text-muted">省 {formatAmount(saved.get(card.id) ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
