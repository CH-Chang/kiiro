import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  ArrowUpRight,
  Clock,
  AlertCircle,
  X,
} from 'lucide-react';
import { Channel, ApplicableCardInfo, ChannelCategory } from '../../../services/api.js';
import { ChannelIcon } from './channelConstants.js';

interface ApplicableCardsPanelProps {
  channel: Channel | null;
  category?: ChannelCategory;
  cards: ApplicableCardInfo[];
  isLoading: boolean;
  error: string | null;
  onNavigateToCards: () => void;
}

export const ApplicableCardsPanel: React.FC<ApplicableCardsPanelProps> = ({
  channel,
  category,
  cards,
  isLoading,
  error,
  onNavigateToCards,
}) => {
  if (!channel) {
    return (
      <div className="py-20 text-center space-y-3">
        <CreditCard className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
        <p className="text-xs text-stone-400">請從左側點選任一通路檢視卡片優惠</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 標題摘要 */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200/80 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040] flex items-center justify-center overflow-hidden shrink-0 border border-[#E6F040]/40">
            <ChannelIcon
              icon={channel.icon}
              className="w-5 h-5 max-w-[28px] max-h-[28px]"
              alt={channel.name}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                {channel.name}
              </h3>
              {category && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                  {category.name}
                </span>
              )}
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/30 text-stone-800 dark:text-[#E6F040] font-semibold">
                反查優惠
              </span>
            </div>
            <p className="text-[11px] text-stone-400 mt-0.5">
              即時反查目前生效之加碼信用卡與回饋率
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 text-center space-y-2">
          <div className="w-5 h-5 mx-auto border-2 border-stone-300 border-t-[#E6F040] rounded-full animate-spin" />
          <p className="text-xs text-stone-400">正在反查適用卡片優惠...</p>
        </div>
      ) : error ? (
        <div className="py-8 text-center text-xs text-rose-500">
          <AlertCircle className="w-5 h-5 mx-auto mb-1 opacity-70" />
          <span>{error}</span>
        </div>
      ) : cards.length === 0 ? (
        <div className="py-10 text-center space-y-3 px-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-stone-100 dark:bg-stone-800/80 flex items-center justify-center text-stone-400">
            <CreditCard className="w-6 h-6 stroke-[1.5]" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
              此通路目前尚無指定加碼卡片
            </h4>
            <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">
              目前持有的卡片未設定此通路的專屬回饋規則。若您持有的信用卡享有此通路加碼，可前往信用卡管理設定。
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToCards}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-stone-700 dark:text-stone-300 text-xs font-medium transition-colors"
          >
            <span>前往卡片管理設定</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] text-stone-400">
            <span>共 {cards.length} 檔生效優惠</span>
            <span>依回饋率排序</span>
          </div>

          <div className="space-y-2.5">
            {cards.map((card, idx) => (
              <div
                key={card.ruleId}
                className={`p-3.5 rounded-2xl border transition-all ${
                  idx === 0
                    ? 'bg-gradient-to-br from-[#E6F040]/10 to-transparent border-[#E6F040]/60 dark:border-[#E6F040]/40'
                    : 'bg-white/60 dark:bg-stone-800/40 border-stone-200/70 dark:border-stone-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {card.paymentMethod.cardName}
                      </span>
                      {idx === 0 && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#E6F040] text-stone-900 font-bold shrink-0">
                          首選
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">
                      {card.paymentMethod.bankName}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                      {card.rate}%
                    </div>
                    <div className="text-[10px] text-stone-400 font-mono">
                      專屬加碼
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-stone-200/60 dark:border-stone-800/60 space-y-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                  <div className="flex items-center justify-between">
                    <span className="truncate">{card.campaignName}</span>
                    <span className="font-mono text-stone-400 shrink-0">
                      {card.maxCashback
                        ? `上限 $${card.maxCashback}/月`
                        : '無回饋上限'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-stone-400">
                    <div className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3 h-3 text-stone-400" />
                      <span>
                        {card.startDate} ~ {card.endDate}
                      </span>
                    </div>
                    {card.isActive && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        生效中
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface MobileApplicableCardsDrawerProps {
  isOpen: boolean;
  channel: Channel | null;
  cards: ApplicableCardInfo[];
  isLoading: boolean;
  onClose: () => void;
  onNavigateToCards: () => void;
}

export const MobileApplicableCardsDrawer: React.FC<MobileApplicableCardsDrawerProps> = ({
  isOpen,
  channel,
  cards,
  isLoading,
  onClose,
  onNavigateToCards,
}) => {
  if (!isOpen || !channel) return null;

  return (
    <AnimatePresence>
      <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs">
        <div className="flex-1" onClick={onClose} />

        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 rounded-t-3xl p-5 max-h-[80vh] overflow-y-auto space-y-4"
        >
          <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-2" />

          <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040] flex items-center justify-center overflow-hidden">
                <ChannelIcon
                  icon={channel.icon}
                  className="w-4 h-4 max-w-[24px] max-h-[24px]"
                  alt={channel.name}
                />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {channel.name}
                </h3>
                <p className="text-[10px] text-stone-400">目前生效優惠卡片反查</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-stone-400">
              反查卡片中...
            </div>
          ) : cards.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-stone-400">此通路目前尚無指定加碼卡片</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToCards();
                }}
                className="text-xs text-stone-900 dark:text-[#E6F040] underline font-medium"
              >
                前往卡片管理設定
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cards.map((card) => (
                <div
                  key={card.ruleId}
                  className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                        {card.paymentMethod.cardName}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {card.paymentMethod.bankName}
                      </div>
                    </div>
                    <div className="text-sm font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                      {card.rate}%
                    </div>
                  </div>
                  <div className="text-[10px] text-stone-400 flex items-center justify-between pt-1 border-t border-stone-200 dark:border-stone-700/60 font-mono">
                    <span>{card.campaignName}</span>
                    <span>
                      {card.startDate} ~ {card.endDate}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
