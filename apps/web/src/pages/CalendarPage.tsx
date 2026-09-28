import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ReceiptText,
  Plus,
  Calendar as CalendarIcon,
  Tag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, CalendarSummary } from '../services/api.js';

interface CalendarPageProps {
  walletId: string;
  onNavigateToRecord?: () => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  walletId,
  onNavigateToRecord,
}) => {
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
  const goToToday = () => {
    setCurrentDate(new Date(2026, 8, 1));
    setSelectedDateKey('2026-09-28');
  };

  // 生成日曆網格
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  // 上個月天數（補白）
  const prevMonthLastDay = new Date(year, month, 0).getDate();

  const days: { day: number; dateKey: string; currentMonth: boolean }[] = [];
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    days.push({
      day: prevMonthLastDay - i,
      dateKey: '',
      currentMonth: false,
    });
  }
  for (let d = 1; d <= totalDays; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({ day: d, dateKey: key, currentMonth: true });
  }

  // 取得選取日期的交易
  const selectedDayTransactions =
    data?.transactions.filter((t) => t.transactionDate.startsWith(selectedDateKey)) || [];

  const selectedDayTotalSpent = selectedDayTransactions.reduce(
    (sum, t) => sum + Number(t.originalAmount),
    0,
  );
  const selectedDayTotalCashback = selectedDayTransactions.reduce(
    (sum, t) => sum + Number(t.cashbackAmount),
    0,
  );

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* 頂部月度生活概覽橫幅 (依 prototype/calendar.html 設計) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-charcoal-card rounded-2xl p-5 sm:p-6 border border-kinari-border dark:border-charcoal-border shadow-xs flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              本月生活總計 · 本月累計支出
            </span>
            <span className="text-xs text-neutral-400 font-mono">
              · {year} 年 {month + 1} 月
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold font-mono text-neutral-900 dark:text-neutral-100">
              NT$ {data ? data.totalMonthSpent.toLocaleString() : '0'}
            </span>
            {data && data.totalMonthCashback > 0 && (
              <span className="text-sm font-mono text-neutral-400 line-through">
                原價 NT$ {(data.totalMonthSpent + data.totalMonthCashback).toLocaleString()}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-md bg-acid text-black font-bold text-xs font-mono flex items-center gap-1 shadow-sm">
              <Sparkles className="w-3 h-3 text-black" />
              已獲回饋 -NT$ {data ? data.totalMonthCashback.toLocaleString() : '0'}
            </span>
          </div>
        </div>

        {onNavigateToRecord && (
          <button
            type="button"
            onClick={onNavigateToRecord}
            className="px-4 py-2.5 rounded-xl bg-acid hover:bg-acid-hover text-black font-bold text-xs flex items-center gap-1.5 shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>記一筆支出</span>
          </button>
        )}
      </motion.div>

      {/* 雙欄佈局：左 7 欄日曆全景，右 5 欄選定日明細與佔比 (依 prototype 設計) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================ */}
        {/* 左欄 (7 欄)：日曆記帳全景 (Calendar Grid)                    */}
        {/* ============================================================ */}
        <section className="lg:col-span-7 bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-4 sm:p-6 space-y-4 shadow-xs">
          {/* 日曆月份切換列 */}
          <div className="flex items-center justify-between pb-3 border-b border-kinari-border dark:border-charcoal-border">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                {year} 年 {month + 1} 月
              </h2>
              <span className="text-xs text-neutral-400">
                共 {data?.transactions.length || 0} 筆支出
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-lg border border-kinari-border dark:border-charcoal-border text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-2.5 py-1 text-xs font-medium border border-kinari-border dark:border-charcoal-border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                今天
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-lg border border-kinari-border dark:border-charcoal-border text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 星期列標頭 (日紅、六藍) */}
          <div className="grid grid-cols-7 text-center text-xs font-medium py-1">
            <span className="text-red-500">日</span>
            <span className="text-neutral-500">一</span>
            <span className="text-neutral-500">二</span>
            <span className="text-neutral-500">三</span>
            <span className="text-neutral-500">四</span>
            <span className="text-neutral-500">五</span>
            <span className="text-blue-500">六</span>
          </div>

          {/* 日曆網格 */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-xs">
            {days.map((item, index) => {
              if (!item.currentMonth) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="h-16 sm:h-20 p-1.5 rounded-xl bg-neutral-100/40 dark:bg-neutral-800/20 text-neutral-400/40 font-mono text-[11px]"
                  >
                    {item.day}
                  </div>
                );
              }

              const dayData = data?.daily[item.dateKey];
              const isSelected = item.dateKey === selectedDateKey;
              const hasCashback = (dayData?.totalCashback || 0) > 0;

              return (
                <motion.button
                  key={item.dateKey}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setSelectedDateKey(item.dateKey)}
                  className={`h-16 sm:h-20 p-1.5 rounded-xl font-mono flex flex-col justify-between cursor-pointer transition-all duration-150 relative text-left border ${
                    isSelected
                      ? 'border-2 border-neutral-900 dark:border-acid bg-acid/15 shadow-sm'
                      : 'border-kinari-border dark:border-charcoal-border hover:border-neutral-900 dark:hover:border-neutral-300'
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span
                      className={`text-[11px] ${
                        isSelected
                          ? 'font-bold text-neutral-900 dark:text-neutral-100'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {String(item.day).padStart(2, '0')}
                    </span>
                    {isSelected ? (
                      <span className="text-[9px] bg-acid text-black font-bold px-1 rounded leading-tight">
                        選中
                      </span>
                    ) : (
                      hasCashback && (
                        <span
                          title={`回饋 NT$ ${dayData?.totalCashback}`}
                          className="w-1.5 h-1.5 rounded-full bg-acid shadow-[0_0_6px_#EAFF00]"
                        />
                      )
                    )}
                  </div>

                  {dayData && dayData.totalSpent > 0 && (
                    <div className="truncate w-full flex items-center justify-between text-[10px] font-bold">
                      <span className="text-neutral-900 dark:text-neutral-100 truncate">
                        ${dayData.totalSpent >= 10000 ? `${(dayData.totalSpent / 1000).toFixed(1)}k` : dayData.totalSpent}
                      </span>
                      {hasCashback && isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-acid" />
                      )}
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* 底部圖例說明 */}
          <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-3 pt-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-acid shadow-[0_0_6px_#EAFF00]" />
              螢光黃圓點：當日享有信用卡回饋折抵
            </span>
            <span className="hidden sm:inline">· 點選任一天即可在右側查看明細或記帳</span>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 右欄 (5 欄)：當日選中明細 + 本月類別圓餅圖 (Pie Chart)         */}
        {/* ============================================================ */}
        <section className="lg:col-span-5 space-y-6">
          {/* 區塊 A: 選定日期明細清單 */}
          <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-2 border-b border-kinari-border dark:border-charcoal-border">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <ReceiptText className="w-4 h-4 text-neutral-500" />
                  <span>{selectedDateKey} 支出明細</span>
                </h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  當日 {selectedDayTransactions.length} 筆支出 · 實付 NT$ {selectedDayTotalSpent.toLocaleString()}
                </p>
              </div>
              {onNavigateToRecord && (
                <button
                  type="button"
                  onClick={onNavigateToRecord}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-acid hover:bg-acid-hover text-black transition"
                >
                  + 記這天
                </button>
              )}
            </div>

            {/* 當日支出項目清單 */}
            {selectedDayTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-400 space-y-1">
                <CalendarIcon className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto" />
                <p>當日無支出紀錄，留白生活</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDayTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-xl bg-neutral-50/70 dark:bg-charcoal border border-kinari-border dark:border-charcoal-border space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                            {tx.channelSnapshot}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-neutral-800 text-neutral-500">
                            通路
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-400 mt-1 flex flex-wrap items-center gap-1.5">
                          <span>💳 {tx.paymentSnapshot}</span>
                          {tx.note && <span>• {tx.note}</span>}
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <div className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                          NT$ {tx.originalAmount.toLocaleString()}
                        </div>
                        {tx.cashbackAmount > 0 && (
                          <div className="text-[11px] font-semibold text-neutral-600 dark:text-acid flex items-center justify-end gap-1 mt-0.5">
                            <span>折抵後 NT$ {tx.netAmount.toLocaleString()}</span>
                            <span className="text-[9px] px-1 rounded bg-acid/20 dark:bg-acid/30 text-black dark:text-acid">
                              省 ${tx.cashbackAmount}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 區塊 B: 本月類別圓餅圖與長條佔比 */}
          {data && data.channelBreakdown.length > 0 && (
            <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  本月消費結構佔比
                </span>
                <span className="text-xs text-neutral-400 font-mono">
                  {data.channelBreakdown.length} 個類別
                </span>
              </div>

              {/* 橫條分佈 */}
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
                    {/* 進度條 */}
                    <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          idx === 0
                            ? 'bg-acid shadow-[0_0_8px_#EAFF00]'
                            : idx === 1
                            ? 'bg-neutral-600 dark:bg-neutral-400'
                            : 'bg-neutral-400 dark:bg-neutral-600'
                        }`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
