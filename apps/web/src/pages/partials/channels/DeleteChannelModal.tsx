import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { Channel, api } from '../../../services/api.js';

interface DeleteChannelModalProps {
  isOpen: boolean;
  targetChannel: Channel | null;
  onClose: () => void;
  onSuccess: (message: string, deletedId: string) => void;
}

export const DeleteChannelModal: React.FC<DeleteChannelModalProps> = ({
  isOpen,
  targetChannel,
  onClose,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !targetChannel) return null;

  const handleDelete = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await api.deleteChannel(targetChannel.id);
      onSuccess(`已刪除通路「${targetChannel.name}」`, targetChannel.id);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '刪除通路失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="w-full max-w-sm bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-4"
        >
          <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </div>

          <div>
            <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              確認刪除「{targetChannel.name}」？
            </h3>
            <p className="text-xs text-stone-400 dark:text-stone-500 mt-1.5 leading-relaxed">
              刪除後此通路將不再出現在快速記帳與清單中。既有的歷史消費紀錄將會妥善保留其文字快照，不受影響。
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition"
            >
              取消
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
            >
              {isSubmitting ? '刪除中...' : '確認刪除'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
