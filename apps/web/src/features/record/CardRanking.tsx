import type { Card, RewardQuote } from '@kiiro/core';
import { useState } from 'react';
import { formatAmount } from '../../shared/format.js';
import { Button } from '../../shared/ui/Button.js';
import { CardFace } from '../cards/CardFace.js';
import { CardPicker } from './CardPicker.js';
import { savedBy, shortlist } from './shortlist.js';

interface CardRankingProps {
  cards: Card[];
  quotes: RewardQuote[];
  selectedId: string | null;
  allowsBalance: boolean;
  isRuleIgnored?: (cardId: string, ruleId: string) => boolean;
  onSelect: (cardId: string | null) => void;
}

const shortlistSize = 3;

const rowClass =
  'group w-full px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-300 hover:bg-ink/5 aria-pressed:bg-ink/5 aria-pressed:shadow-[inset_4px_0_0_rgb(var(--marker))]';

export function CardRanking({ cards, quotes, selectedId, allowsBalance, isRuleIgnored, onSelect }: CardRankingProps) {
  const [picking, setPicking] = useState(false);
  const quoteOf = new Map(quotes.map((quote) => [quote.cardId, quote]));
  const rows = shortlist(cards, selectedId, shortlistSize).map((card) => ({
    id: card.id,
    name: `${card.bankName} ${card.name}`,
    card: card as Card | null,
    quote: quoteOf.get(card.id),
    saved: savedBy(quoteOf.get(card.id)),
  }));
  if (selectedId && !cards.some((card) => card.id === selectedId)) {
    rows.unshift({ id: selectedId, name: '已移除的卡片', card: null, quote: quoteOf.get(selectedId), saved: savedBy(quoteOf.get(selectedId)) });
  }
  const best = Math.max(1, ...rows.map((row) => row.saved));
  const ruleNames = new Map(cards.flatMap((card) => card.rules.map((rule) => [rule.id, rule.name] as const)));

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map(({ id, name, card, quote, saved }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === selectedId} onClick={() => onSelect(id)} className={`flex items-center gap-3 ${rowClass}`}>
              {card && (
                <span className="block w-18 shrink-0">
                  <CardFace {...card} thumbnail />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">{name}</span>
                  {id === cards[0]?.id && saved > 0 && cards.length > 1 && (
                    <span className="mr-auto shrink-0 bg-marker px-1.5 text-xs text-[#191a1c]">最划算</span>
                  )}
                  <span className="shrink-0 font-figure text-xl font-bold">{formatAmount(saved)}</span>
                </span>
                <span className="mt-1.5 block h-1.5 bg-line">
                  <span className="block h-full bg-ink transition-[width] duration-700" style={{ width: `${(saved / best) * 100}%` }} />
                </span>
              </span>
            </button>
            {id === selectedId && quote && (
              <div aria-live="polite" className="px-3 pb-2.5 text-sm">
                {quote.lines.map((line) => {
                  const ignored = Boolean(isRuleIgnored?.(id, line.ruleId));
                  return (
                    <p key={line.ruleId} className={`flex justify-between gap-3 py-0.5 ${ignored ? 'text-muted' : ''}`}>
                      <span className={`truncate ${ignored ? 'line-through' : ''}`}>{ruleNames.get(line.ruleId)}</span>
                      <span className="shrink-0">
                        <span className={ignored ? 'line-through' : ''}>省 {formatAmount(line.amount)}</span>
                        {ignored && ' · 帳本忽略'}
                      </span>
                    </p>
                  );
                })}
                {quote.fee > 0 && (
                  <p className="flex justify-between gap-3 py-0.5">
                    <span>海外手續費</span>
                    <span>+{formatAmount(quote.fee)}</span>
                  </p>
                )}
                {quote.lines.length === 0 && <p className="text-muted">沒有符合的回饋規則</p>}
              </div>
            )}
          </li>
        ))}
        {allowsBalance && (
          <li>
            <button type="button" aria-pressed={!selectedId} onClick={() => onSelect(null)} className={rowClass}>
              <span className="font-medium">帳戶或餘額</span>
              <span className="ml-2 text-xs text-muted">不計算回饋</span>
            </button>
          </li>
        )}
      </ul>
      {cards.length > shortlistSize && (
        <Button className="mt-3 w-full" onClick={() => setPicking(true)}>
          全部 {cards.length} 張
        </Button>
      )}
      {picking && <CardPicker cards={cards} quotes={quotes} selectedId={selectedId} onSelect={onSelect} onClose={() => setPicking(false)} />}
    </>
  );
}
