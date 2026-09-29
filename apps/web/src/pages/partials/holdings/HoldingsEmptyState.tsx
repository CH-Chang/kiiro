import React from 'react';
import { CreditCard, Plus, Layers } from 'lucide-react';

interface HoldingsEmptyStateProps {
  onOpenAddHolding: () => void;
  onNavigateToCatalog: () => void;
}

export const HoldingsEmptyState: React.FC<HoldingsEmptyStateProps> = ({
  onOpenAddHolding,
  onNavigateToCatalog,
}) => {
  return (
    <div className="py-16 px-4 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-white/40 dark:bg-stone-900/40 flex flex-col items-center justify-center max-w-lg mx-auto">
      <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 mb-4 shadow-inner">
        <CreditCard className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold mb-1 text-stone-900 dark:text-white">您的卡夾目前尚無卡片</h3>
      <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mb-6 leading-relaxed">
        點擊下方按鈕，直接從系統資料庫挑選收納您的信用卡，或是前往資料庫收錄專屬新卡。
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onOpenAddHolding}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-stone-900 text-white hover:bg-stone-800 dark:bg-[#E6F040] dark:text-stone-900 dark:hover:bg-[#d8e236] transition shadow-xs"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>從卡片庫挑選新增</span>
        </button>
        <button
          type="button"
          onClick={onNavigateToCatalog}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-xl border border-stone-200/80 dark:border-stone-700/80 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
        >
          <Layers className="w-4 h-4" />
          <span>瀏覽卡片資料庫</span>
        </button>
      </div>
    </div>
  );
};
