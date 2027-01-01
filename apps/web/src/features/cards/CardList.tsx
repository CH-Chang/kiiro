import type { Card } from '@kiiro/core';
import { useEffect, useRef, useState } from 'react';
import { BankLogo } from './BankLogo.js';

const searchFrom = 8;

interface CardListProps {
  cards: Card[];
  selectedId: string;
  onSelect: (cardId: string) => void;
}

export function CardList({ cards, selectedId, onSelect }: CardListProps) {
  const [search, setSearch] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const keyword = search.trim().toLowerCase();
  const shown = cards.filter(({ bankName, name }) => `${bankName} ${name}`.toLowerCase().includes(keyword));
  const marksOwned = cards.some((card) => card.owned) && cards.some((card) => !card.owned);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-current=true]');
    if (!list || !selected) return;
    const offset = selected.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (offset < 0 || offset + selected.offsetHeight > list.clientHeight) list.scrollTop += offset;
  }, [selectedId]);

  return (
    <div className="flex min-w-0 flex-col gap-3 md:sticky md:top-20 md:max-h-[calc(100dvh-6rem)]">
      {cards.length >= searchFrom && (
        <input
          type="search"
          aria-label="搜尋卡片"
          placeholder={`搜尋 ${cards.length} 張卡片或銀行`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="control shrink-0"
        />
      )}
      <ul ref={listRef} aria-label="卡片" className="max-h-56 min-h-0 overflow-y-auto overscroll-contain border-y border-t-2 border-line border-t-ink md:max-h-none">
        {shown.map((card) => (
          <li key={card.id} className="border-b border-line last:border-0">
            <button
              type="button"
              aria-current={card.id === selectedId}
              title={`${card.bankName} ${card.name}`}
              onClick={() => onSelect(card.id)}
              className="flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-sm transition-shadow duration-300 hover:bg-ink/5 aria-[current=true]:font-bold aria-[current=true]:shadow-[inset_4px_0_0_rgb(var(--marker))] md:min-h-9"
            >
              <BankLogo code={card.bankCode} className="size-5" />
              <span className="min-w-0 flex-1 truncate">
                <span className="sr-only">{card.bankName} </span>
                {card.name}
              </span>
              {marksOwned && card.owned && <span className="shrink-0 bg-marker px-1.5 text-xs font-medium text-[#191a1c]">我有</span>}
            </button>
          </li>
        ))}
        {!shown.length && <li className="px-3 py-3 text-sm text-muted">找不到符合的卡片</li>}
      </ul>
    </div>
  );
}
