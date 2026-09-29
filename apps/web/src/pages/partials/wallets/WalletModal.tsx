import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Wallet } from '../../../services/api.js';

interface WalletModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  targetWallet?: Wallet | null;
  isLoading?: boolean;
  onClose: () => void;
  onSubmit: (name: string, isShared: boolean) => Promise<void>;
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

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'EDIT' && targetWallet) {
      setName(targetWallet.name);
      setIsShared(Boolean(targetWallet.isShared));
    } else {
      setName('');
      setIsShared(true);
    }
  }, [isOpen, mode, targetWallet]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSubmit(name.trim(), isShared);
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
          className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800 shadow-2xl z-10"
        >
          <h3 className="text-xl font-normal tracking-tight mb-2 text-stone-900 dark:text-stone-100">
            {mode === 'CREATE' ? '新建帳本冊目' : '修改帳本名稱'}
          </h3>
          <p className="text-xs text-stone-400 mb-6 font-mono">
            {mode === 'CREATE' ? 'CREATE A NEW FINANCIAL ARCHIVE' : 'RENAME LEDGER ARCHIVE'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                帳本命名
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：2026 東京春櫻、日常居所生活"
                autoFocus
                required
                className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:border-[#E6F040] transition-colors"
              />
            </div>

            {mode === 'CREATE' && (
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="isShared"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="w-4 h-4 rounded text-stone-900 accent-[#E6F040]"
                />
                <label htmlFor="isShared" className="text-xs text-stone-600 dark:text-stone-300">
                  允許多人共同編輯協作
                </label>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-stone-100 dark:border-stone-800">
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
                className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 disabled:opacity-50 transition"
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
