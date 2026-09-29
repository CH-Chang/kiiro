import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ArrowRight,
  Edit3,
  Trash2,
  Sparkles,
  ArrowUpRight,
  Check,
  Copy,
  Receipt,
  Calendar,
} from 'lucide-react';
import { Wallet, WalletSummary } from '../../../services/api.js';

interface WalletDetailCardProps {
  wallet: Wallet;
  currentIndex: number;
  isCurrentActive: boolean;
  summary: WalletSummary;
  copiedId: string | null;
  onSelectWallet: (id: string) => void;
  onOpenEditModal: () => void;
  onOpenDeleteModal: () => void;
  onOpenStatementModal: () => void;
  onNavigateToRecord?: (walletId: string) => void;
  onCopyInvite: (walletId: string) => void;
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 400,
      damping: 30,
    },
  },
};

export const WalletDetailCard: React.FC<WalletDetailCardProps> = ({
  wallet,
  currentIndex,
  isCurrentActive,
  summary,
  copiedId,
  onSelectWallet,
  onOpenEditModal,
  onOpenDeleteModal,
  onOpenStatementModal,
  onNavigateToRecord,
  onCopyInvite,
}) => {
  return (
    <div className="flex flex-col justify-between space-y-10">
      {/* 冊本編號與類型標籤 */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs tracking-widest text-stone-400 dark:text-stone-400 font-medium font-mono">
            NO. 0{currentIndex + 1}
          </span>
          <span className="w-1 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
          <span className="text-xs tracking-widest text-stone-500 dark:text-stone-400 uppercase">
            {wallet.isShared ? 'Shared Ledger · 共同維護' : 'Private Ledger · 個人專屬'}
          </span>
        </div>

        {/* 帳本名稱 */}
        <div className="group relative inline-block">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-stone-900 dark:text-stone-50 leading-tight">
            {wallet.name}
          </h2>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
            style={{ originX: 0 }}
            className="mt-2.5 h-[3px] w-28 bg-[#E6F040] shadow-[0_0_12px_rgba(230,240,64,0.7)]"
          />
        </div>

        {/* 結帳週期與報表標籤 */}
        <div className="mt-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-stone-100 dark:bg-stone-850 text-stone-600 dark:text-stone-300 border border-stone-200/80 dark:border-stone-800">
            <Calendar className="w-3.5 h-3.5 text-[#9aa214] dark:text-[#E6F040]" />
            <span>
              {wallet.isBillingEnabled && wallet.billingDay
                ? `結帳功能已開啟 · 每月 ${wallet.billingDay} 日結帳出帳`
                : '一般流水帳 · 未啟用結帳出帳功能'}
            </span>
          </span>
        </div>

        {/* 當前使用中指示與名稱編輯 */}
        <div className="flex items-center gap-4 mt-6">
          {isCurrentActive ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium tracking-wider">
              <CheckCircle2 size={13} />
              <span>當前作用中帳本</span>
            </span>
          ) : (
            <motion.button
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectWallet(wallet.id)}
              className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white tracking-wider transition-colors"
            >
              <span>設為預設使用</span>
              <ArrowRight size={12} />
            </motion.button>
          )}

          <span className="text-stone-300 dark:text-stone-700">|</span>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenEditModal}
            className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
            title="重命名帳本"
          >
            <Edit3 size={12} />
            <span>重新命名</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenDeleteModal}
            className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors ml-auto"
            title="刪除帳本"
          >
            <Trash2 size={12} />
            <span>封存移除</span>
          </motion.button>
        </div>
      </motion.div>

      {/* 累計開銷與現金回饋 */}
      <motion.div
        variants={itemVariants}
        className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60"
      >
        <div className="space-y-6">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-stone-400 dark:text-stone-400 mb-1">
              Total Expenditures · 本冊累積支出
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-stone-400 dark:text-stone-400 font-mono">NT$</span>
              <span className="text-4xl sm:text-5xl font-normal tracking-tight font-mono text-stone-900 dark:text-stone-100">
                {summary.totalSpent.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-stone-400 dark:text-stone-400 mb-1">
                Cashback · 回饋收益
              </div>
              <div className="text-lg font-mono font-medium text-emerald-600 dark:text-emerald-400">
                +NT$ {summary.totalCashback.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-stone-400 dark:text-stone-400 mb-1">
                Records · 交易筆數
              </div>
              <div className="text-lg font-medium text-stone-700 dark:text-stone-300">
                <span className="font-mono">{summary.transactionCount}</span>{' '}
                <span className="text-xs text-stone-400 font-normal">筆記帳</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 核心行動按鈕 */}
      <motion.div
        variants={itemVariants}
        className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
      >
        {onNavigateToRecord && (
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigateToRecord(wallet.id)}
            className="group flex-1 flex items-center justify-between px-6 py-4 rounded-xl bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 hover:shadow-lg transition-all"
          >
            <div className="flex items-center gap-3">
              <Sparkles size={16} className="text-[#E6F040] dark:text-stone-900" />
              <span className="text-xs tracking-wider font-medium">記一筆到此帳本</span>
            </div>
            <ArrowUpRight
              size={16}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </motion.button>
        )}

        <motion.button
          whileHover={{ scale: 1.02, y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenStatementModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-xl border border-stone-200 dark:border-stone-800 hover:border-[#E6F040] dark:hover:border-[#E6F040] hover:bg-stone-50 dark:hover:bg-stone-800/60 text-stone-800 dark:text-stone-200 text-xs font-medium transition-all shadow-xs"
        >
          <Receipt size={15} className="text-[#9aa214] dark:text-[#E6F040]" />
          <span>結帳報表</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02, y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onCopyInvite(wallet.id)}
          className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-xl border border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600 text-stone-600 dark:text-stone-300 text-xs transition-colors"
        >
          {copiedId === 'share-btn' ? (
            <>
              <Check size={14} className="text-emerald-500" />
              <span>已複製邀請碼</span>
            </>
          ) : (
            <>
              <Copy size={14} className="text-stone-400" />
              <span>複製邀請 ID</span>
            </>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
};
