import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Trash2, X } from 'lucide-react';
import { api, Card } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';

interface EditHoldingModalProps {
  isOpen: boolean;
  holding: Card | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onDelete: (id: string) => void;
}

export const EditHoldingModal: React.FC<EditHoldingModalProps> = ({
  isOpen,
  holding,
  onClose,
  onSuccess,
  onDelete,
}) => {
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cycleDay, setCycleDay] = useState(10);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && holding) {
      setLast4(holding.cardLastFour || '');
      setExpiry(holding.expiryDate || '');
      setCycleDay(holding.billingCycleDay || 10);
      setNote(holding.note || '');
      setErrorMsg(null);
    }
  }, [isOpen, holding]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holding) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await api.updateCard(holding.id, {
        cardLastFour: last4.trim(),
        expiryDate: expiry.trim(),
        billingCycleDay: cycleDay,
        note: note.trim(),
      });
      onSuccess('持卡個人設定已成功更新！');
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '更新持卡失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!holding) return;
    onDelete(holding.id);
  };

  if (!isOpen || !holding) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
            <div className="flex items-center gap-2">
              <BankLogo bank={holding.bank} size="sm" />
              <h3 className="text-base font-bold truncate">
                持卡設定 · {holding.cardName}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
              <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 font-medium">
                <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                <span>個人持卡資料（AES-256 加密存儲）</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs block text-stone-500 mb-1">末四碼</label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="例如 3410"
                    value={last4}
                    onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center tracking-widest text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs block text-stone-500 mb-1">有效月年 MM/YY</label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="12/28"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs block text-stone-500 mb-1">自訂結帳日</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={cycleDay}
                    onChange={(e) => setCycleDay(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs font-mono hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs block text-stone-500 mb-1">備註 / 暱稱</label>
                  <input
                    type="text"
                    placeholder="如：網購主力卡"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800">
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>從卡夾移除</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
                >
                  {isSubmitting ? '儲存中...' : '儲存變更'}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
