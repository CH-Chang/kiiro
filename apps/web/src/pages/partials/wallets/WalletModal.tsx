import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Calendar } from 'lucide-react';
import { Wallet } from '../../../services/api.js';

interface WalletModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  targetWallet?: Wallet | null;
  isLoading?: boolean;
  onClose: () => void;
  onSubmit: (name: string, isShared: boolean, isBillingEnabled: boolean, billingDay?: number) => Promise<void>;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  mode,
  targetWallet,
  isLoading = false,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [isBillingEnabled, setIsBillingEnabled] = useState(false);
  const [billingDay, setBillingDay] = useState(10);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'EDIT' && targetWallet) {
      setName(targetWallet.name);
      setIsShared(Boolean(targetWallet.isShared));
      setIsBillingEnabled(Boolean(targetWallet.isBillingEnabled));
      setBillingDay(targetWallet.billingDay || 10);
    } else {
      setName('');
      setIsShared(true);
      setIsBillingEnabled(false);
      setBillingDay(10);
    }
  }, [isOpen, mode, targetWallet]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSubmit(name.trim(), isShared, isBillingEnabled, isBillingEnabled ? billingDay : undefined);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className="relative w-full max-w-md p-7 sm:p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xl z-10 max-h-[92vh] overflow-y-auto"
        >
          <h3 className="text-xl font-normal tracking-tight mb-1.5 text-stone-900 dark:text-stone-100">
            {mode === 'CREATE' ? '新建帳本冊目' : '修改帳本屬性與設定'}
          </h3>
          <p className="text-xs text-stone-400 mb-5 font-mono">
            {mode === 'CREATE' ? 'CREATE A NEW FINANCIAL ARCHIVE' : 'UPDATE LEDGER SETTINGS'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
                帳本命名 *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：2026 東京春櫻、日常居所生活"
                autoFocus
                required
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:border-[#E6F040] transition-colors"
              />
            </div>

            {mode === 'CREATE' && (
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="isShared"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="w-4 h-4 rounded text-stone-900 accent-[#E6F040]"
                />
                <label htmlFor="isShared" className="text-xs text-stone-600 dark:text-stone-300 cursor-pointer">
                  允許多人共同編輯協作
                </label>
              </div>
            )}

            {/* 結帳週期與報表設定 */}
            <div className="pt-2">
              <div className="p-3.5 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-700/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#9aa214] dark:text-[#E6F040]" />
                      <span>定期結帳出帳功能</span>
                    </span>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      劃分每期結帳區間，彙整當期消費總額與回饋報表
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isBillingEnabled}
                      onChange={(e) => setIsBillingEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer dark:bg-stone-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-stone-600 peer-checked:bg-[#E6F040]" />
                  </label>
                </div>

                {isBillingEnabled ? (
                  <div className="pt-2 border-t border-stone-200/60 dark:border-stone-700/60 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs text-stone-700 dark:text-stone-300 font-medium">
                        每月帳單結帳日
                      </label>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-stone-400">每月</span>
                        <select
                          value={billingDay}
                          onChange={(e) => setBillingDay(Number(e.target.value))}
                          className="px-2.5 py-1 text-xs font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 outline-none focus:border-[#E6F040]"
                        >
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                            <option key={d} value={d}>
                              {d} 日
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <p className="text-[11px] text-stone-400 dark:text-stone-500 leading-relaxed font-mono">
                      例：設為 {billingDay} 日，則每月 {billingDay === 31 ? 1 : billingDay + 1} 日至次月 {billingDay} 日的消費將彙整為一期出帳。
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-stone-400 dark:text-stone-500 italic">
                    未開啟時，將依日曆月份（自然月）檢視流水帳與報表。
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition"
              >
                取消
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="submit"
                disabled={isLoading || !name.trim()}
                className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 disabled:opacity-50 transition shadow-xs"
              >
                {isLoading && <Loader2 size={13} className="animate-spin" />}
                <span>{mode === 'CREATE' ? '確認建立' : '儲存更新'}</span>
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
