import React from 'react';

export const CatalogSkeleton: React.FC<{ count?: number; showBankBar?: boolean }> = ({
  count = 8,
  showBankBar = true,
}) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between pb-1">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E6F040] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#d4de2a]" />
        </span>
        <span className="text-[11px] font-mono tracking-widest uppercase text-stone-400 dark:text-stone-500">
          CATALOG SYNCHRONIZING · 正在檢索卡片資料庫...
        </span>
      </div>
      <div className="h-3 w-16 bg-stone-200/70 dark:bg-stone-800/80 rounded animate-pulse" />
    </div>

    {showBankBar && (
      <div className="bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="h-8 w-44 bg-stone-200/80 dark:bg-stone-800/80 rounded-xl animate-pulse" />
          <div className="h-8 w-28 bg-stone-200/80 dark:bg-stone-800/80 rounded-xl animate-pulse" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div
              key={i}
              className="h-6 w-20 rounded-full bg-stone-200/60 dark:bg-stone-800/60 animate-pulse"
            />
          ))}
        </div>
      </div>
    )}

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-3.5 space-y-3 shadow-xs"
        >
          <div className="w-full aspect-[1.586/1] rounded-xl bg-stone-200/70 dark:bg-stone-800/70 p-3.5 flex flex-col justify-between relative overflow-hidden animate-pulse">
            <div className="flex items-center justify-between">
              <div className="w-6 h-6 rounded-full bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-14 h-3.5 rounded-full bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
            <div className="space-y-1.5 my-auto">
              <div className="w-28 h-4 rounded bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-16 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
            <div className="flex items-center justify-between">
              <div className="w-16 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-12 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="w-16 h-3 rounded bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
            <div className="w-12 h-5 rounded-lg bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
