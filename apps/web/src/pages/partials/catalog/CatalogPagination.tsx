import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CatalogPaginationProps {
  currentPage: number;
  totalPages: number;
  totalFiltered: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const CatalogPagination: React.FC<CatalogPaginationProps> = ({
  currentPage,
  totalPages,
  totalFiltered,
  pageSize,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 pb-2 border-t border-stone-200/80 dark:border-stone-800 text-xs">
      <div className="text-stone-500 dark:text-stone-400 font-mono">
        顯示第 {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalFiltered)} 筆，共 {totalFiltered} 張卡片
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => {
            onPageChange(Math.max(1, currentPage - 1));
            window.scrollTo({ top: 120, behavior: 'smooth' });
          }}
          className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1 font-medium text-stone-700 dark:text-stone-300"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>上一頁</span>
        </button>

        <div className="flex items-center gap-1">
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
            .map((p, idx, arr) => {
              const prev = arr[idx - 1];
              return (
                <React.Fragment key={p}>
                  {prev && p - prev > 1 && (
                    <span className="px-1 text-stone-400 dark:text-stone-500">…</span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onPageChange(p);
                      window.scrollTo({ top: 120, behavior: 'smooth' });
                    }}
                    className={`min-w-8 h-8 rounded-xl font-mono text-xs font-semibold transition ${
                      currentPage === p
                        ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 shadow-xs'
                        : 'border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {p}
                  </button>
                </React.Fragment>
              );
            })}
        </div>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => {
            onPageChange(Math.min(totalPages, currentPage + 1));
            window.scrollTo({ top: 120, behavior: 'smooth' });
          }}
          className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1 font-medium text-stone-700 dark:text-stone-300"
        >
          <span>下一頁</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
