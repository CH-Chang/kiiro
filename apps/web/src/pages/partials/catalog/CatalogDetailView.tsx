import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Plus,
  Edit3,
  Trash2,
} from 'lucide-react';
import { Card, CashbackRule, Channel, PaymentTool } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';

interface CatalogDetailViewProps {
  card: Card;
  channels: Channel[];
  tools: PaymentTool[];
  onToggleDiscontinued: (cardId: string, currentDiscontinued: boolean) => void;
  onOpenEditCatalogWizard: (card: Card, e?: React.MouseEvent) => void;
  onDeleteCatalog: (cardId: string) => void;
  onOpenCreateRule: () => void;
  onOpenEditRule: (rule: CashbackRule) => void;
  onDeleteRule: (ruleId: string) => void;
}

export const CatalogDetailView: React.FC<CatalogDetailViewProps> = ({
  card,
  channels,
  tools,
  onToggleDiscontinued,
  onOpenEditCatalogWizard,
  onDeleteCatalog,
  onOpenCreateRule,
  onOpenEditRule,
  onDeleteRule,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-center gap-6">
        <div
          className={`w-full md:w-64 aspect-[1.586/1] rounded-xl p-4 relative flex flex-col justify-between overflow-hidden shadow-md shrink-0 ${
            card.imageUrl
              ? 'bg-stone-900'
              : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
          }`}
        >
          {card.imageUrl && (
            <>
              <img
                src={card.imageUrl}
                alt={card.cardName}
                className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </>
          )}
          <div className="relative z-10 flex items-center justify-between">
            <BankLogo bank={card.bank} bankName={card.bankName} size="sm" />
            {card.isDiscontinued && (
              <span className="px-2 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[10px] font-bold shadow-xs">
                已停發/下市
              </span>
            )}
          </div>
          <div className="relative z-10">
            <h3 className="text-base font-bold text-white tracking-wide truncate">
              {card.cardName}
            </h3>
          </div>
          <div className="relative z-10 text-[11px] text-stone-300 flex justify-between font-mono">
            <span>{card.bankName}</span>
            <span>{card.rules?.length || 0} 項生效活動</span>
          </div>
        </div>

        <div className="flex-1 space-y-3 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-stone-900 dark:text-white">{card.cardName}</h2>
                {card.isDiscontinued && (
                  <span className="px-2 py-0.5 rounded-md bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[11px] font-semibold border border-stone-300 dark:border-stone-700">
                    已下市
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                發卡機構：{card.bankName}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onToggleDiscontinued(card.id, Boolean(card.isDiscontinued))
                }
                className={`px-3 py-1.5 text-xs rounded-xl border transition flex items-center gap-1 font-medium ${
                  card.isDiscontinued
                    ? 'border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 hover:bg-emerald-100'
                    : 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 bg-amber-50/50 hover:bg-amber-100'
                }`}
              >
                <span>{card.isDiscontinued ? '🔄 恢復上市' : '📦 標記下市'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => onOpenEditCatalogWizard(card, e)}
                className="px-3 py-1.5 text-xs rounded-xl border border-stone-200/80 dark:border-stone-700/80 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1.5 font-medium"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>編輯卡片屬性</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteCatalog(card.id)}
                className="px-3 py-1.5 text-xs rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition flex items-center gap-1 font-medium"
                title="永久刪除"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>永久刪除</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/60 dark:border-stone-700/60">
              <span className="text-stone-400 dark:text-stone-500 block mb-0.5">收錄活動數量</span>
              <span className="font-semibold text-stone-800 dark:text-stone-200 font-mono">
                {card.rules?.length || 0} 筆規則
              </span>
            </div>
            <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/60 dark:border-stone-700/60">
              <span className="text-stone-400 dark:text-stone-500 block mb-0.5">卡面外觀狀態</span>
              <span className="font-semibold text-stone-800 dark:text-stone-200 truncate block">
                {card.imageUrl ? '自訂卡面圖片' : '色票漸層風格'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2 text-stone-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-[#E6F040]" />
              <span>回饋檔期與常態活動規則</span>
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              常態基礎回饋與指定通路加碼均作為活動規則管理，記帳時自動依最高回饋率進行試算。
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCreateRule}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>新增活動規則</span>
          </motion.button>
        </div>

        {(!card.rules || card.rules.length === 0) ? (
          <div className="py-12 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30">
            <p className="text-xs text-stone-500 dark:text-stone-400">目前尚無活動規則，請點擊上方按鈕建立。</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {card.rules.map((rule) => {
              const ruleRateNum = Number(rule.rate ?? rule.bonusRate ?? 0);
              const channel = channels.find((ch) => ch.id === rule.channelId);
              const tool = tools.find((t) => t.id === rule.paymentToolId);
              const isBaseRegular = (rule.campaignName || rule.name || '').includes('一般');

              return (
                <div
                  key={rule.id}
                  className="p-4 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800/80 shadow-xs flex flex-col justify-between gap-3 hover:border-stone-300 dark:hover:border-stone-700 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                            {rule.campaignName || rule.name}
                          </h4>
                          {isBaseRegular && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-medium">
                              常態基礎
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-stone-500 dark:text-stone-400 block mt-0.5 font-mono">
                          期間：{rule.startDate || '常態'} ~ {rule.endDate || '無期限'}
                        </span>
                      </div>
                      <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                        +{ruleRateNum}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                      {channel ? (
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                          通路：{channel.name}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400">
                          全通路適用
                        </span>
                      )}
                      {tool && (
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                          支付：{tool.name}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-mono">
                        上限：
                        {rule.maxCashback
                          ? `NT$ ${rule.maxCashback}/月`
                          : rule.monthlyCap
                          ? `NT$ ${rule.monthlyCap}/月`
                          : '無上限'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800/80 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenEditRule(rule)}
                      className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 transition"
                      title="編輯活動"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 transition"
                      title="刪除活動"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
