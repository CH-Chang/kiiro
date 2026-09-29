import React from 'react';
import { Search, X, Settings } from 'lucide-react';
import { Channel, ChannelCategory } from '../../../services/api.js';
import { getCategoryIconComponent } from './channelConstants.js';

interface ChannelFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: string;
  onSelectCategory: (code: string) => void;
  categories: ChannelCategory[];
  channels: Channel[];
  filteredCount: number;
  onOpenCategoryManager: () => void;
}

export const ChannelFilterBar: React.FC<ChannelFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categories,
  channels,
  filteredCount,
  onOpenCategoryManager,
}) => {
  return (
    <div className="space-y-4">
      {/* 搜尋框與統計 */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜尋通路名稱或關鍵字..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-white/70 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-[#E6F040] focus:border-[#E6F040] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-stone-400">
          <span className="font-mono">
            {filteredCount} / {channels.length}
          </span>
          <span>個通路</span>
        </div>
      </div>

      {/* 類別篩選滑動膠囊 */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
        <button
          type="button"
          onClick={() => onSelectCategory('ALL')}
          className={`px-3 py-1.5 rounded-full transition-all whitespace-nowrap text-xs font-medium ${
            selectedCategory === 'ALL'
              ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 shadow-2xs font-semibold'
              : 'bg-stone-100/80 hover:bg-stone-200/80 dark:bg-stone-800/60 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400'
          }`}
        >
          全部類別 ({channels.length})
        </button>

        {categories.map((cat) => {
          const count = channels.filter(
            (c) => (c.category || 'GENERAL') === cat.code,
          ).length;
          if (count === 0 && selectedCategory !== cat.code) return null;
          const Icon = getCategoryIconComponent(cat.icon);
          const isSelected = selectedCategory === cat.code;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.code)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all whitespace-nowrap text-xs ${
                isSelected
                  ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 shadow-2xs font-semibold'
                  : 'bg-stone-100/80 hover:bg-stone-200/80 dark:bg-stone-800/60 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-75 font-mono">({count})</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenCategoryManager}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800/80 whitespace-nowrap text-xs transition-colors"
          title="編修生活消費類別"
        >
          <Settings className="w-3 h-3" />
          <span>編修類別</span>
        </button>
      </div>
    </div>
  );
};
