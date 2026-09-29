import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Card, Channel, PaymentTool } from '../../../services/api.js';

interface HoldingRulesPanelProps {
  holding: Card | null;
  channels: Channel[];
  tools: PaymentTool[];
  onNavigateToCatalogRules: (catalogCardId: string) => void;
}

export const HoldingRulesPanel: React.FC<HoldingRulesPanelProps> = ({
  holding,
  channels,
  tools,
  onNavigateToCatalogRules,
}) => {
  if (!holding) return null;

  const rules = holding.rules || [];

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[#E6F040]" />
            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
              權益與回饋活動輯錄
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] font-semibold">
              {rules.length} 檔生效中
            </span>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            常態基礎回饋 {holding.baseCashbackRate}% · 記帳時優先依通路活動最高回饋自動試算
          </p>
        </div>

        {holding.catalogCardId && (
          <button
            type="button"
            onClick={() => onNavigateToCatalogRules(holding.catalogCardId!)}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs shrink-0"
          >
            <span>策展活動</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {rules.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-white/40 dark:bg-stone-850/40 space-y-3">
          <Sparkles className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
          <p className="text-xs text-stone-500 dark:text-stone-400">
            此卡目前套用全通路常態基礎回饋 ({holding.baseCashbackRate}%)
          </p>
          {holding.catalogCardId && (
            <button
              type="button"
              onClick={() => onNavigateToCatalogRules(holding.catalogCardId!)}
              className="text-xs text-[#9aa214] dark:text-[#E6F040] font-medium hover:underline"
            >
              前往卡片資料庫設定加碼活動規則 →
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => {
            const ruleRate = Number(rule.rate ?? rule.bonusRate ?? 0);
            const channel = channels.find((ch) => ch.id === rule.channelId);
            const tool = tools.find((t) => t.id === rule.paymentToolId);

            return (
              <motion.div
                key={rule.id}
                whileHover={{ y: -2 }}
                className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-4 shadow-xs flex items-center justify-between gap-4 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate">
                      {rule.campaignName || rule.name}
                    </h4>
                    {rule.monthlyCap ? (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                        上限 NT$ {rule.monthlyCap}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        無上限
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                    <span>
                      通路：
                      <strong className="font-medium text-stone-700 dark:text-stone-300">
                        {channel?.name || '全通路一般消費'}
                      </strong>
                    </span>
                    {tool && (
                      <span>
                        支付：
                        <strong className="font-medium text-stone-700 dark:text-stone-300">
                          {tool.name}
                        </strong>
                      </span>
                    )}
                    <span className="font-mono text-[11px]">
                      {rule.startDate || '常態'} ~ {rule.endDate || '無期限'}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline gap-0.5 px-3 py-1.5 rounded-xl bg-stone-900 text-[#E6F040] dark:bg-[#E6F040] dark:text-stone-900 font-mono font-extrabold text-base sm:text-lg shrink-0 shadow-xs">
                  <span>+{ruleRate}%</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
