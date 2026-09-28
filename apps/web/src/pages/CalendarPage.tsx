import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, ReceiptText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, CalendarSummary, TransactionRecord } from '../services/api.js';

interface CalendarPageProps {
  walletId: string;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ walletId }) => {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 8, 1)); // 2026-09
  const [data, setData] = useState<CalendarSummary | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>('2026-09-28');
  const [loading, setLoading] = useState(false);

  const yearMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    api.getCalendar(walletId, yearMonth).then((res) => {
      if (isMounted) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [walletId, yearMonth]);

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // 生成日曆網格
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const days: { day: number; dateKey: string; currentMonth: boolean }[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    days.push({ day: 0, dateKey: '', currentMonth: false });
  }
  for (let d = 1; d <= totalDays; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({ day: d, dateKey: key, currentMonth: true });
  }

  // 取得選取日期的交易
  const selectedDayTransactions =
    data?.transactions.filter((t) => t.transactionDate.startsWith(selectedDateKey)) || [];

  return (
    <div className="pb-24 pt-4 px-4 max-w-2xl mx-auto space-y-6">
      {/* 月度摘要看板 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm flex items-center justify-between"
      >
        <div>
          <div className="text-xs text-neutral-400 font-medium tracking-wider">本月累計支出</div>
          <div className="text-2xl font-bold font-mono text-neutral-900 dark:text-neutral-100 mt-1">
            NT$ {data ? data.totalMonthSpent.toLocaleString() : '0'}
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-neutral-400 font-medium flex items-center justify-end gap-1">
            <Sparkles className="w-3.5 h-3.5 text-neutral-800 dark:text-acid" />
            已獲回饋
          </div>
          <div className="text-xl font-bold font-mono text-neutral-900 dark:text-acid mt-1 flex items-center justify-end gap-1">
            <span>+ NT$ {data ? data.totalMonthCashback.toLocaleString() : '0'}</span>
          </div>
        </div>
      </motion.div>

      {/* 日曆全景卡片 */}
      <div className="p-4 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm">
        {/* 月份切換列 */}
        <div className="flex items-center justify-between mb-4 px-1">
          <button
            type="button"
            onClick={prevMonth}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="font-mono font-semibold text-base text-neutral-800 dark:text-neutral-200">
            {year} 年 {month + 1} 月
          </div>
          <button
            type="button"
            onClick={nextMonth}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 星期標頭 */}
        <div className="grid grid-cols-7 text-center text-xs font-medium text-neutral-400 mb-2">
          <span>日</span>
          <span>一</span>
          <span>二</span>
          <span>三</span>
          <span>四</span>
          <span>五</span>
          <span>六</span>
        </div>

        {/* 日期網格 */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((item, index) => {
            if (!item.currentMonth) {
              return <div key={`empty-${index}`} className="h-16" />;
            }

            const dayData = data?.daily[item.dateKey];
            const isSelected = item.dateKey === selectedDateKey;
            const hasCashback = (dayData?.totalCashback || 0) > 0;

            return (
              <motion.button
                key={item.dateKey}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => setSelectedDateKey(item.dateKey)}
                className={`h-16 rounded-xl flex flex-col justify-between p-1.5 text-left border transition-all duration-150 relative ${
                  isSelected
                    ? 'border-neutral-900 dark:border-acid bg-neutral-50 dark:bg-charcoal'
                    : 'border-transparent hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-mono font-medium ${
                      isSelected
                        ? 'font-bold text-neutral-900 dark:text-acid'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {item.day}
                  </span>
                  {hasCashback && (
                    <span
                      title={`回饋 NT$ ${dayData?.totalCashback}`}
                      className="w-1.5 h-1.5 rounded-full bg-acid shadow-[0_0_6px_#EAFF00]"
                    />
                  )}
                </div>

                {dayData && (
                  <div className="truncate w-full text-right">
                    <span className="text-[10px] font-mono font-semibold text-neutral-900 dark:text-neutral-200">
                      ${dayData.totalSpent >= 1000 ? `${(dayData.totalSpent / 1000).toFixed(1)}k` : dayData.totalSpent}
                    </span>
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 選定日期支出清單 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedDateKey}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-2.5">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-neutral-500" />
              <span className="font-mono text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                {selectedDateKey} 支出明細
              </span>
            </div>
            <span className="text-xs text-neutral-400">
              共 {selectedDayTransactions.length} 筆
            </span>
          </div>

          {selectedDayTransactions.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-400">
              當日無支出紀錄，留白生活
            </div>
          ) : (
            <div className="divide-y divide-kinari-border dark:divide-charcoal-border">
              {selectedDayTransactions.map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {tx.channelSnapshot}
                    </div>
                    <div className="text-xs text-neutral-400 flex items-center gap-2 mt-0.5">
                      <span>{tx.paymentSnapshot}</span>
                      {tx.note && <span>• {tx.note}</span>}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-neutral-900 dark:text-neutral-100">
                      NT$ {tx.originalAmount.toLocaleString()}
                    </div>
                    {tx.cashbackAmount > 0 && (
                      <div className="font-mono text-[11px] font-semibold text-neutral-700 dark:text-acid flex items-center justify-end gap-1">
                        <span>折抵後 NT$ {tx.netAmount.toLocaleString()}</span>
                        <span className="text-[10px] px-1 rounded bg-acid/20 dark:bg-acid/30 text-black dark:text-acid">
                          省 ${tx.cashbackAmount}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 消費佔比圓餅圖分析 */}
      {data && data.channelBreakdown.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-4">
          <div className="text-xs font-semibold text-neutral-400 tracking-wider">
            月度消費結構佔比
          </div>

          <div className="space-y-3">
            {data.channelBreakdown.map((item, idx) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    {item.name}
                  </span>
                  <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    NT$ {item.amount.toLocaleString()} ({item.percentage}%)
                  </span>
                </div>
                {/* 條狀佔比 */}
                <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      idx === 0
                        ? 'bg-acid shadow-[0_0_8px_#EAFF00]'
                        : idx === 1
                        ? 'bg-neutral-400 dark:bg-neutral-500'
                        : 'bg-neutral-300 dark:bg-neutral-600'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
