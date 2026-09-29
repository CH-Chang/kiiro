import React from 'react';

export const HoldingsSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between pb-1">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E6F040] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#d4de2a]" />
        </span>
        <span className="text-[11px] font-mono tracking-widest uppercase text-stone-400 dark:text-stone-500">
          HOLDINGS SYNCHRONIZING · 正在檢索卡夾資產...
        </span>
      </div>
      <div className="h-3 w-16 bg-stone-200/70 dark:bg-stone-800/80 rounded animate-pulse" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center space-y-4">
        <div className="w-full h-10 bg-stone-200/60 dark:bg-stone-800/60 rounded-xl animate-pulse" />
        <div className="w-68 aspect-[1.586/1] rounded-2xl bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
        <div className="w-full h-32 bg-stone-200/50 dark:bg-stone-800/50 rounded-2xl animate-pulse" />
      </div>
      <div className="lg:col-span-6 xl:col-span-7 space-y-3">
        <div className="w-full h-20 bg-stone-200/60 dark:bg-stone-800/60 rounded-2xl animate-pulse" />
        <div className="w-full h-24 bg-stone-200/50 dark:bg-stone-800/50 rounded-2xl animate-pulse" />
        <div className="w-full h-24 bg-stone-200/50 dark:bg-stone-800/50 rounded-2xl animate-pulse" />
      </div>
    </div>
  </div>
);
