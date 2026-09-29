import React from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  BookOpen,
  UserPlus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { WalletMemberInfo, WalletSummary } from '../../../services/api.js';

interface WalletCollaboratorsPanelProps {
  members: WalletMemberInfo[];
  summary: WalletSummary;
  onOpenAddMember: () => void;
  onRoleChange: (memberId: string, role: string) => void;
  onRemoveMember: (memberId: string) => void;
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

export const WalletCollaboratorsPanel: React.FC<WalletCollaboratorsPanelProps> = ({
  members,
  summary,
  onOpenAddMember,
  onRoleChange,
  onRemoveMember,
}) => {
  return (
    <div className="space-y-10 lg:pl-8 lg:border-l border-stone-200/50 dark:border-stone-800/60">
      {/* 冊本狀態條 */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040]" />
          <span>雲端即時同步</span>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
          <Users size={12} className="text-stone-400" />
          <span>{members.length} 位協作成員</span>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
          <BookOpen size={12} className="text-stone-400" />
          <span>本月累計 {summary.transactionCount} 筆</span>
        </div>
      </motion.div>

      {/* 1. 成員與權限管理 */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200/40 dark:border-stone-800/40">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-stone-400" />
            <h3 className="text-xs uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400 font-medium">
              Collaborators · 協作者權限
            </h3>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenAddMember}
            className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
          >
            <UserPlus size={12} />
            <span>新增成員</span>
          </motion.button>
        </div>

        {/* 成員列表 */}
        <div className="divide-y divide-stone-100 dark:divide-stone-800/50">
          {members.map((m) => {
            const isOwner = m.role === 'OWNER';
            return (
              <motion.div
                key={m.id}
                whileHover={{ x: 4 }}
                transition={{ duration: 0.15 }}
                className="py-3 flex items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-xs font-medium text-stone-600 dark:text-stone-300">
                    {(m.displayName || m.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-normal text-stone-900 dark:text-stone-100 truncate">
                        {m.displayName || m.email}
                      </span>
                      {isOwner && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E6F040]/30 text-stone-800 dark:text-[#E6F040] font-medium font-mono">
                          OWNER
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">
                      {m.email}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isOwner ? (
                    <span className="text-xs text-stone-400 flex items-center gap-1 font-normal">
                      <ShieldCheck size={13} />
                      <span>創立者</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      <select
                        value={m.role}
                        onChange={(e) => onRoleChange(m.id, e.target.value)}
                        className="text-xs bg-transparent text-stone-600 dark:text-stone-300 border-none outline-none cursor-pointer hover:text-stone-900 dark:hover:text-white"
                      >
                        <option value="EDITOR" className="dark:bg-stone-900">
                          可編輯 (Editor)
                        </option>
                        <option value="VIEWER" className="dark:bg-stone-900">
                          唯讀閱覽 (Viewer)
                        </option>
                      </select>

                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onRemoveMember(m.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-stone-300 hover:text-rose-500 transition-all"
                        title="移除成員"
                      >
                        <X size={13} />
                      </motion.button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* 2. 近期記帳紀實預覽 */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200/40 dark:border-stone-800/40">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-stone-400" />
            <h3 className="text-xs uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400 font-medium">
              Recent Log · 近期流動紀實
            </h3>
          </div>
        </div>

        {summary.recentTransactions.length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-400 font-normal tracking-wider">
            目前尚無任何記帳記錄
          </div>
        ) : (
          <div className="space-y-3">
            {summary.recentTransactions.map((tx) => (
              <motion.div
                key={tx.id}
                whileHover={{ x: 4 }}
                transition={{ duration: 0.15 }}
                className="flex items-center justify-between py-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-stone-400 font-mono">
                    {new Date(tx.date).toLocaleDateString('zh-TW', {
                      month: '2-digit',
                      day: '2-digit',
                    })}
                  </span>
                  <span className="text-stone-800 dark:text-stone-200 font-normal">
                    {tx.note || tx.channelName || '日常消費'}
                  </span>
                  {tx.channelName && (
                    <span className="text-[10px] text-stone-400 px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">
                      {tx.channelName}
                    </span>
                  )}
                </div>
                <span className="font-mono text-stone-900 dark:text-stone-100 font-medium">
                  -NT$ {tx.amount.toLocaleString()}
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};
