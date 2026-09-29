import React from 'react';
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Bank } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';

interface CatalogFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  bankFilter: string;
  onBankFilterChange: (bankId: string) => void;
  banks: Bank[];
  showAllBanks: boolean;
  onToggleShowAllBanks: () => void;
  catalogActivityFilter: 'ALL' | 'HAS_RULES' | 'NO_RULES';
  onActivityFilterChange: (filter: 'ALL' | 'HAS_RULES' | 'NO_RULES') => void;
  catalogCount: number;
  catalogStats: { total: number; hasRules: number; noRules: number };
  currentPage: number;
  totalPages: number;
  totalFiltered: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  getBankCardCount: (bankId: string, shortName: string) => number;
}

export const CatalogFilterBar: React.FC<CatalogFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  bankFilter,
  onBankFilterChange,
  banks,
  showAllBanks,
  onToggleShowAllBanks,
  catalogActivityFilter,
  onActivityFilterChange,
  catalogCount,
  catalogStats,
  currentPage,
  totalPages,
  totalFiltered,
  onPrevPage,
  onNextPage,
  getBankCardCount,
}) => {
  const displayedBanks = showAllBanks ? banks : banks.slice(0, 15);

  return (
    <div className="space-y-3 bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-xs">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="搜尋卡片名稱、發卡銀行..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
          <button
            type="button"
            onClick={onToggleShowAllBanks}
            className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1.5 text-stone-600 dark:text-stone-300 font-medium"
          >
            <span>{showAllBanks ? '收合常用銀行' : `展開全部銀行 (${banks.length} 家)`}</span>
            {showAllBanks ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => onBankFilterChange('ALL')}
          className={`px-3 py-1 text-xs rounded-full transition font-medium ${
            bankFilter === 'ALL'
              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold shadow-xs'
              : 'bg-stone-100 hover:bg-stone-200/70 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
          }`}
        >
          全部 ({catalogCount})
        </button>
        {displayedBanks.map((bank) => {
          const count = getBankCardCount(bank.id, bank.shortName);
          return (
            <button
              key={bank.id}
              type="button"
              onClick={() => onBankFilterChange(bank.id)}
              className={`px-2.5 py-1 text-xs rounded-full transition flex items-center gap-1.5 ${
                bankFilter === bank.id
                  ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold shadow-xs'
                  : 'bg-stone-100 hover:bg-stone-200/70 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <BankLogo bank={bank} size="sm" />
              <span>{bank.shortName}</span>
              {count > 0 && <span className="opacity-60 text-[10px]">({count})</span>}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-stone-100 dark:border-stone-800 text-xs">
        <div className="flex items-center gap-1.5 p-1 bg-stone-100/90 dark:bg-stone-800/90 rounded-xl">
          <button
            type="button"
            onClick={() => onActivityFilterChange('ALL')}
            className={`px-3 py-1 rounded-lg font-medium transition ${
              catalogActivityFilter === 'ALL'
                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            全部卡片 ({catalogStats.total})
          </button>
          <button
            type="button"
            onClick={() => onActivityFilterChange('HAS_RULES')}
            className={`px-3 py-1 rounded-lg font-medium transition flex items-center gap-1 ${
              catalogActivityFilter === 'HAS_RULES'
                ? 'bg-[#E6F040] text-stone-900 shadow-xs font-bold'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>已設定活動 ({catalogStats.hasRules})</span>
          </button>
          <button
            type="button"
            onClick={() => onActivityFilterChange('NO_RULES')}
            className={`px-3 py-1 rounded-lg font-medium transition ${
              catalogActivityFilter === 'NO_RULES'
                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            未設定活動 ({catalogStats.noRules})
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-stone-500 dark:text-stone-400">
          <span>
            第 {currentPage} / {totalPages} 頁（符合 {totalFiltered} 張）
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={onPrevPage}
              className="p-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 disabled:opacity-30 disabled:pointer-events-none transition"
              title="上一頁"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={onNextPage}
              className="p-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 disabled:opacity-30 disabled:pointer-events-none transition"
              title="下一頁"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
