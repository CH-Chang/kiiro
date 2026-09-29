import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  FileSpreadsheet,
  Printer,
  Download,
  Calendar,
  Sparkles,
  Receipt,
  ChevronDown,
} from 'lucide-react';
import { api, Wallet, WalletStatementReport } from '../../../services/api.js';
import { MaterialSpinner } from '../../../components/MaterialSpinner.js';

interface WalletStatementModalProps {
  isOpen: boolean;
  wallet: Wallet | null;
  onClose: () => void;
}

export const WalletStatementModal: React.FC<WalletStatementModalProps> = ({
  isOpen,
  wallet,
  onClose,
}) => {
  const [selectedCycleKey, setSelectedCycleKey] = useState<string>('');
  const [report, setReport] = useState<WalletStatementReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadStatement = async (cycleKey?: string) => {
    if (!wallet) return;
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await api.getWalletStatement(wallet.id, cycleKey);
      setReport(data);
      if (!cycleKey && data.activeCycleKey) {
        setSelectedCycleKey(data.activeCycleKey);
      }
    } catch (err: any) {
      setErrorMessage(err.message || '載入結帳報表失敗');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && wallet) {
      setSelectedCycleKey('');
      loadStatement();
    }
  }, [isOpen, wallet?.id]);

  if (!isOpen || !wallet) return null;

  const handleCycleChange = (newKey: string) => {
    setSelectedCycleKey(newKey);
    loadStatement(newKey);
  };

  // 匯出 CSV 報表
  const handleExportCSV = () => {
    if (!report || report.items.length === 0) return;

    const headers = [
      '消費日期',
      '項目/說明',
      '通路',
      '付款方式',
      '回饋前金額(NT$)',
      '回饋金(NT$)',
      '回饋後實付(NT$)',
      '備註',
    ];

    const rows = report.items.map((item) => [
      item.date,
      `"${(item.item || '').replace(/"/g, '""')}"`,
      `"${(item.channelSnapshot || '').replace(/"/g, '""')}"`,
      `"${(item.paymentSnapshot || '').replace(/"/g, '""')}"`,
      item.originalAmount,
      item.cashbackAmount,
      item.netAmount,
      `"${(item.note || '').replace(/"/g, '""')}"`,
    ]);

    // 加入彙整統計列
    rows.push([]);
    rows.push([
      '本期彙總',
      `共 ${report.summary.count} 筆`,
      '',
      '',
      report.summary.totalOriginalAmount,
      report.summary.totalCashbackAmount,
      report.summary.totalNetAmount,
      '',
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cycleTag = report.activeCycleKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    link.download = `${wallet.name}_結帳報表_${cycleTag}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          className="relative w-full max-w-4xl p-5 sm:p-7 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        >
          {/* Header 資訊列 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200/80 dark:border-stone-800 shrink-0">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-lg bg-[#E6F040] text-stone-900 flex items-center justify-center">
                  <Receipt className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-50">
                  {wallet.name} · 結帳報表
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                  {report?.wallet.isBillingEnabled
                    ? `結帳日：每月 ${report.wallet.billingDay} 日`
                    : '自然月份出帳'}
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                匯整各期帳單明細、回饋前消費總額、累積回饋收益與回饋後實際支出
              </p>
            </div>

            {/* 功能控制區：切換期別、匯出 CSV、列印、關閉 */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              {report && report.availableCycles.length > 0 && (
                <div className="relative">
                  <select
                    value={selectedCycleKey}
                    onChange={(e) => handleCycleChange(e.target.value)}
                    className="pl-3 pr-8 py-1.5 text-xs font-mono font-medium rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 outline-none focus:border-[#E6F040] appearance-none cursor-pointer"
                  >
                    <option value="ALL">全部歷史明細</option>
                    {report.availableCycles.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label} ({c.count} 筆)
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                </div>
              )}

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={!report || report.items.length === 0}
                className="px-3 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition flex items-center gap-1.5 disabled:opacity-40"
                title="匯出為 CSV 試算表"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">匯出 CSV</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="p-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition"
                title="列印報表"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                title="關閉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 錯誤反饋 */}
          {errorMessage && (
            <div className="my-3 p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800 shrink-0">
              {errorMessage}
            </div>
          )}

          {/* 內容區塊 */}
          <div className="flex-1 overflow-y-auto pt-4 space-y-4 pr-1">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-stone-400">
                <MaterialSpinner size={32} />
                <span className="text-xs font-mono">正在編製結帳報表...</span>
              </div>
            ) : !report || report.items.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/40 dark:bg-stone-900/40 space-y-2">
                <FileSpreadsheet className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  此期別內尚無任何消費記帳明細
                </p>
              </div>
            ) : (
              <>
                {/* 報表本期統計 Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60">
                    <span className="text-[11px] text-stone-400 dark:text-stone-500 block mb-0.5">
                      消費總額 (回饋前)
                    </span>
                    <span className="text-lg sm:text-xl font-bold font-mono text-stone-900 dark:text-stone-100">
                      NT$ {report.summary.totalOriginalAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40">
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block mb-0.5 flex items-center gap-1 font-medium">
                      <Sparkles className="w-3 h-3" />
                      <span>累積回饋收益</span>
                    </span>
                    <span className="text-lg sm:text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      +NT$ {report.summary.totalCashbackAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#E6F040]/15 dark:bg-[#E6F040]/10 border border-[#E6F040]/60 dark:border-[#E6F040]/30">
                    <span className="text-[11px] text-stone-600 dark:text-stone-300 block mb-0.5 font-medium">
                      實付淨額 (回饋後)
                    </span>
                    <span className="text-lg sm:text-xl font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                      NT$ {report.summary.totalNetAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60">
                    <span className="text-[11px] text-stone-400 dark:text-stone-500 block mb-0.5">
                      當期筆數
                    </span>
                    <span className="text-lg sm:text-xl font-bold font-mono text-stone-800 dark:text-stone-200">
                      {report.summary.count} 筆
                    </span>
                  </div>
                </div>

                {/* 報表清單明細表格 */}
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-50 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-b border-stone-200 dark:border-stone-700 font-medium">
                        <tr>
                          <th className="py-2.5 px-3">日期</th>
                          <th className="py-2.5 px-3">項目與備註</th>
                          <th className="py-2.5 px-3">通路 / 付款快照</th>
                          <th className="py-2.5 px-3 text-right">回饋前</th>
                          <th className="py-2.5 px-3 text-right">回饋金</th>
                          <th className="py-2.5 px-3 text-right">回饋後 (實付)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80 bg-white dark:bg-stone-900">
                        {report.items.map((item) => (
                          <tr
                            key={item.id}
                            className="hover:bg-stone-50/70 dark:hover:bg-stone-800/40 transition"
                          >
                            <td className="py-2.5 px-3 font-mono text-stone-600 dark:text-stone-300 whitespace-nowrap">
                              {item.date}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-stone-900 dark:text-stone-100">
                              <div>{item.item}</div>
                              {item.note && item.note !== item.item && (
                                <div className="text-[10px] text-stone-400 dark:text-stone-500">
                                  {item.note}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-stone-500 dark:text-stone-400">
                              <span className="font-medium text-stone-700 dark:text-stone-300">
                                {item.channelSnapshot || '一般通路'}
                              </span>
                              {item.paymentSnapshot && (
                                <span className="text-[10px] text-stone-400 block font-mono">
                                  {item.paymentSnapshot}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-stone-700 dark:text-stone-200 font-semibold whitespace-nowrap">
                              NT$ {item.originalAmount.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-medium whitespace-nowrap">
                              {item.cashbackAmount > 0
                                ? `+NT$ ${item.cashbackAmount.toLocaleString()}`
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                              NT$ {item.netAmount.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-stone-50/80 dark:bg-stone-800/60 font-semibold border-t border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100">
                        <tr>
                          <td className="py-2.5 px-3 font-medium">合計 ({report.summary.count} 筆)</td>
                          <td colSpan={2} />
                          <td className="py-2.5 px-3 text-right font-mono font-bold">
                            NT$ {report.summary.totalOriginalAmount.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                            +NT$ {report.summary.totalCashbackAmount.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-[#8c940c] dark:text-[#E6F040]">
                            NT$ {report.summary.totalNetAmount.toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-400 shrink-0">
            <span>
              {report ? report.activeCycleLabel : ''}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-medium transition"
            >
              關閉
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
