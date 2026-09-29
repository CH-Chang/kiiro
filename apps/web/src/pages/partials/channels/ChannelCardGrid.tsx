import React from 'react';
import { motion } from 'framer-motion';
import { Edit3, Trash2, ChevronRight, Layers, Settings, Plus } from 'lucide-react';
import { Channel, ChannelCategory } from '../../../services/api.js';
import {
  ChannelIcon,
  getCategoryBadgeClass,
  isCustomImageIcon,
} from './channelConstants.js';

interface ChannelCardGridProps {
  channels: Channel[];
  filteredChannels: Channel[];
  categories: ChannelCategory[];
  selectedChannelId: string | null;
  onSelectChannel: (channelId: string) => void;
  onOpenEditModal: (channel: Channel, e?: React.MouseEvent) => void;
  onOpenDeleteModal: (channel: Channel, e?: React.MouseEvent) => void;
  onOpenCreateModal: () => void;
  onOpenCategoryManager: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 400,
      damping: 30,
    },
  },
};

export const ChannelCardGrid: React.FC<ChannelCardGridProps> = ({
  channels,
  filteredChannels,
  categories,
  selectedChannelId,
  onSelectChannel,
  onOpenEditModal,
  onOpenDeleteModal,
  onOpenCreateModal,
  onOpenCategoryManager,
}) => {
  const getCategoryInfo = (catCode?: string) => {
    const found = categories.find((c) => c.code === catCode);
    if (found) return found;
    return {
      id: 'general',
      code: 'GENERAL',
      name: '日常綜合',
      color: 'stone',
      description: '綜合日常消費情境',
    };
  };

  if (channels.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="py-16 sm:py-24 text-center max-w-md mx-auto px-4"
      >
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-stone-400">
          <Layers className="w-7 h-7 stroke-[1.5]" />
        </div>
        <h3 className="text-base sm:text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
          尚未建立任何消費通路
        </h3>
        <p className="text-xs text-stone-400 dark:text-stone-500 leading-relaxed mb-6">
          當前保持純淨未設定狀態。您可以根據日常消費習慣，自由建立超商、外送、網購或常用店家標籤，選擇生活分類或自訂專屬 Logo 圖示。
        </p>
        <div className="flex items-center justify-center gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCategoryManager}
            className="px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>編修類別</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCreateModal}
            className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>建立第一個通路</span>
          </motion.button>
        </div>
      </motion.div>
    );
  }

  if (filteredChannels.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-stone-400 bg-white/40 dark:bg-stone-900/30 rounded-2xl border border-stone-200 dark:border-stone-800">
        查無符合條件的通路
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-3"
    >
      {filteredChannels.map((ch) => {
        const isSelected = ch.id === selectedChannelId;
        const cat = getCategoryInfo(ch.category);
        const badgeClass = getCategoryBadgeClass(cat.color);

        return (
          <motion.div
            key={ch.id}
            variants={itemVariants}
            layout
            onClick={() => onSelectChannel(ch.id)}
            className={`group relative p-4 sm:p-4.5 rounded-2xl cursor-pointer transition-all duration-200 border flex items-center justify-between gap-3 ${
              isSelected
                ? 'bg-white dark:bg-stone-850 border-[#E6F040] shadow-sm ring-1 ring-[#E6F040]/60'
                : 'bg-white/70 dark:bg-stone-850/50 hover:bg-white dark:hover:bg-stone-850 border-stone-200/80 dark:border-stone-800/80 hover:border-stone-300 dark:hover:border-stone-700'
            }`}
          >
            {/* 選中左側螢光標記條 */}
            {isSelected && (
              <motion.span
                layoutId="selectedIndicator"
                className="absolute left-0 top-3 bottom-3 w-1 bg-[#E6F040] rounded-r-full"
              />
            )}

            <div className="flex items-center gap-3.5 min-w-0 pl-1">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden transition-colors ${
                  isSelected
                    ? 'bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040]'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 group-hover:bg-stone-200/60 dark:group-hover:bg-stone-700/60'
                }`}
              >
                <ChannelIcon
                  icon={ch.icon}
                  className="w-5 h-5 max-w-[28px] max-h-[28px]"
                  alt={ch.name}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                    {ch.name}
                  </h3>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-medium shrink-0 ${badgeClass}`}
                  >
                    {cat.name}
                  </span>
                  {isCustomImageIcon(ch.icon) && (
                    <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                      自訂圖示
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-500 mt-0.5 flex items-center gap-1.5">
                  <span>點擊反查專屬優惠</span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-stone-400 dark:text-stone-500">
                    {cat.description}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.92 }}
                onClick={(e) => onOpenEditModal(ch, e)}
                title="編輯通路與圖示"
                className="p-2 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <Edit3 className="w-4 h-4 stroke-[1.8]" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.92 }}
                onClick={(e) => onOpenDeleteModal(ch, e)}
                title="刪除通路"
                className="p-2 rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <Trash2 className="w-4 h-4 stroke-[1.8]" />
              </motion.button>

              <div className="lg:hidden text-stone-300 dark:text-stone-700 pl-1">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
};
