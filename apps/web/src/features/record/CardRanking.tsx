import type { Card, RewardQuote } from '@kiiro/core';
import { formatAmount } from '../../shared/format.js';

interface CardRankingProps {
  cards: Card[];
  quotes: RewardQuote[];
  selectedId: string | null;
  allowsBalance: boolean;
  onSelect: (cardId: string | null) => void;
}

const savedBy = (quote?: RewardQuote) => quote?.lines.reduce((sum, line) => sum + line.amount, 0) ?? 0;

const rowClass =
  'group w-full px-3 py-2.5 text-left transition-[background-color,box-shadow] duration-300 hover:bg-ink/5 aria-pressed:bg-ink/5 aria-pressed:shadow-[inset_4px_0_0_rgb(var(--marker))]';

export function CardRanking({ cards, quotes, selectedId, allowsBalance, onSelect }: CardRankingProps) {
  const quoteOf = new Map(quotes.map((quote) => [quote.cardId, quote]));
  const names = new Map(cards.map((card) => [card.id, `${card.bankName} ${card.name}`]));
  if (selectedId && !names.has(selectedId)) names.set(selectedId, '已移除的卡片');
  const rows = [...names]
    .map(([id, name]) => ({ id, name, quote: quoteOf.get(id), saved: savedBy(quoteOf.get(id)) }))
    .sort((a, b) => b.saved - (b.quote?.fee ?? 0) - a.saved + (a.quote?.fee ?? 0));
  const best = Math.max(1, ...rows.map((row) => row.saved));
  const ruleNames = new Map(cards.flatMap((card) => card.rules.map((rule) => [rule.id, rule.name] as const)));

  return (
    <ul className="divide-y divide-line">
      {rows.map(({ id, name, quote, saved }, index) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={id === selectedId}
            onClick={() => onSelect(id)}
            className={rowClass}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{name}</span>
              {index === 0 && saved > 0 && rows.length > 1 && (
                <span className="mr-auto shrink-0 bg-marker px-1.5 text-xs text-[#191a1c]">最划算</span>
              )}
              <span className="shrink-0 font-figure text-xl font-bold">{formatAmount(saved)}</span>
            </span>
            <span className="mt-1.5 block h-1.5 bg-line">
              <span className="block h-full bg-ink transition-[width] duration-700" style={{ width: `${(saved / best) * 100}%` }} />
            </span>
          </button>
          {id === selectedId && quote && (
            <div aria-live="polite" className="px-3 pb-2.5 text-sm">
              {quote.lines.map((line) => (
                <p key={line.ruleId} className="flex justify-between gap-3 py-0.5">
                  <span className="truncate">{ruleNames.get(line.ruleId)}</span>
                  <span className="shrink-0">省 {formatAmount(line.amount)}</span>
                </p>
              ))}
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
  );
}
