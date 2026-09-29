import React from 'react';
import { Sparkles, Check, Edit3, Plus } from 'lucide-react';
import { Card } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';

interface CatalogCardGridProps {
  cards: Card[];
  holdings: Card[];
  onOpenEditCatalogWizard: (card: Card, e?: React.MouseEvent) => void;
  onSelectDetailCard: (cardId: string) => void;
  onQuickAddHolding: (card: Card) => void;
}

export const CatalogCardGrid: React.FC<CatalogCardGridProps> = ({
  cards,
  holdings,
  onOpenEditCatalogWizard,
  onSelectDetailCard,
  onQuickAddHolding,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const hasCustomImage = Boolean(card.imageUrl);
        const isOwned = holdings.some(
          (h) => h.catalogCardId === card.id || h.cardName === card.cardName,
        );
        const hasRules = Boolean(card.rules && card.rules.length > 0);
        const rulesCount = card.rules ? card.rules.length : 0;
        const topRule = card.rules?.[0];

        return (
          <div
            key={card.id}
            className={`group bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-3.5 shadow-xs hover:shadow-md transition space-y-2.5 flex flex-col justify-between ${
              card.isDiscontinued ? 'opacity-85' : ''
            }`}
          >
            <div
              className={`w-full aspect-[1.586/1] rounded-xl p-3 relative flex flex-col justify-between overflow-hidden shadow-xs ${
                hasCustomImage
                  ? 'bg-stone-900'
                  : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
              }`}
            >
              {hasCustomImage && (
                <>
                  <img
                    src={card.imageUrl}
                    alt={card.cardName}
                    className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </>
              )}
              <div className="relative z-10 flex items-center justify-between pointer-events-none">
                <div className="w-6 h-4.5 rounded bg-gradient-to-tr from-amber-200 to-amber-400 border border-amber-500/30 opacity-80" />
                <div className="flex items-center gap-1">
                  {card.isDiscontinued && (
                    <span className="px-1.5 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[9px] font-bold shadow-xs">
                      已停發
                    </span>
                  )}
                  {hasRules ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#E6F040] text-stone-900 text-[9px] font-extrabold flex items-center gap-0.5 shadow-xs">
                      <Sparkles className="w-2.5 h-2.5" />
                      已設定活動
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-full bg-black/60 text-stone-300 border border-stone-700/60 text-[9px] font-medium shadow-xs">
                      未設定活動
                    </span>
                  )}
                  {isOwned && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center gap-0.5 shadow-xs">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                      已持有
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <BankLogo bank={card.bank} bankName={card.bankName} size="sm" />
                <span className="text-xs text-stone-500 dark:text-stone-400 font-medium truncate">
                  {card.bankName}
                </span>
              </div>

              <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate">
                {card.cardName}
              </h4>

              <div className="flex items-center justify-between text-[11px] font-mono">
                {hasRules ? (
                  <>
                    <span className="text-stone-700 dark:text-stone-300 font-semibold truncate flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shrink-0" />
                      {topRule?.campaignName ? `${topRule.campaignName} ${topRule.rate}%` : `已設定活動`}
                    </span>
                    <span className="text-[#858e0a] dark:text-[#E6F040] font-bold shrink-0">{rulesCount} 檔活動</span>
                  </>
                ) : (
                  <>
                    <span className="text-stone-400 dark:text-stone-500">尚未配置活動規則</span>
                    <span className="text-stone-400 dark:text-stone-500 shrink-0">0 檔活動</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800/80 text-[11px]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => onOpenEditCatalogWizard(card, e)}
                  className="p-1 rounded-md text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  title="編輯卡片名稱與外觀"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectDetailCard(card.id)}
                  className="font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition flex items-center gap-1"
                >
                  <span>活動 ({rulesCount})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onQuickAddHolding(card)}
                className="px-2.5 py-1 rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-[11px] hover:opacity-90 transition flex items-center gap-1 shadow-xs"
              >
                <Plus className="w-3 h-3" />
                <span>{card.isDiscontinued ? '收納(停發)' : '收納'}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
