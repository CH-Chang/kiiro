import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const LogoutConfirmModal: React.FC<LogoutConfirmModalProps> = ({
  isOpen,
  onClose,
  onLogout,
}) => {
  if (!isOpen) return null;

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
          className="relative w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 shadow-2xl z-10 text-center"
        >
          <h3 className="text-lg font-normal mb-2 text-stone-900 dark:text-stone-50">
            確定要登出 KIIRO 帳戶？
          </h3>
          <p className="text-xs text-stone-400 mb-6 leading-relaxed">
            登出後本機的快速存取憑證將被移除，您可隨時透過 Google 帳號再次登入。
          </p>
          <div className="flex items-center justify-center gap-3">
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
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onLogout}
              className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 transition"
            >
              確認登出
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
