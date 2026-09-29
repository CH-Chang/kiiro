import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, PenTool, Eye } from 'lucide-react';

interface AddMemberModalProps {
  isOpen: boolean;
  isLoading?: boolean;
  onClose: () => void;
  onSubmit: (name: string, email: string, role: 'EDITOR' | 'VIEWER') => Promise<void>;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  isOpen,
  isLoading = false,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSubmit(name.trim(), email.trim(), role);
    setName('');
    setEmail('');
    setRole('EDITOR');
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
          className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 shadow-2xl z-10"
        >
          <h3 className="text-xl font-normal tracking-tight mb-2 text-stone-900 dark:text-stone-100">
            邀請新協作者
          </h3>
          <p className="text-xs text-stone-400 mb-6 font-mono">
            INVITE COLLABORATOR
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                成員名稱
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：Alex"
                required
                className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:border-[#E6F040]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                電子郵件
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                required
                className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 text-sm focus:outline-none focus:border-[#E6F040]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                指派權限
              </label>
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setRole('EDITOR')}
                  className={`p-3 rounded-xl border text-xs text-left transition-all ${
                    role === 'EDITOR'
                      ? 'border-[#E6F040] bg-[#E6F040]/10 font-medium text-stone-900 dark:text-stone-100'
                      : 'border-stone-200 dark:border-stone-700 text-stone-500 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <PenTool size={12} />
                    <span>可編輯者</span>
                  </div>
                  <p className="text-[10px] text-stone-400">可共同登記與編輯交易</p>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setRole('VIEWER')}
                  className={`p-3 rounded-xl border text-xs text-left transition-all ${
                    role === 'VIEWER'
                      ? 'border-[#E6F040] bg-[#E6F040]/10 font-medium text-stone-900 dark:text-stone-100'
                      : 'border-stone-200 dark:border-stone-700 text-stone-500 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Eye size={12} />
                    <span>閱覽者</span>
                  </div>
                  <p className="text-[10px] text-stone-400">僅可查看報表與明細</p>
                </motion.button>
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
                className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 transition"
              >
                {isLoading && <Loader2 size={13} className="animate-spin mr-1" />}
                <span>確認加入</span>
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
