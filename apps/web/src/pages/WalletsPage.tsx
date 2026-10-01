import React, { useState, useEffect } from 'react';
import {
  Plus,
  KeyRound,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Wallet, WalletMemberInfo, WalletSummary, getCurrentUserId } from '../services/api.js';
import { APP_VERSION } from '../version.js';
import {
  WalletModal,
  JoinWalletModal,
  AddMemberModal,
  DeleteWalletModal,
  WalletHeaderNav,
  WalletDetailCard,
  WalletCollaboratorsPanel,
  WalletStatementModal,
} from './partials/wallets/index.js';

export * from './partials/wallets/index.js';

interface WalletsPageProps {
  currentWalletId: string;
  onSelectWallet: (id: string) => void;
  onNavigateToRecord?: (walletId: string) => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.05,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.2,
    },
  },
};

export const WalletsPage: React.FC<WalletsPageProps> = ({
  currentWalletId,
  onSelectWallet,
  onNavigateToRecord,
}) => {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // 當前帳本的成員清單與統計摘要
  const [members, setMembers] = useState<WalletMemberInfo[]>([]);
  const [summary, setSummary] = useState<WalletSummary>({
    totalSpent: 0,
    totalCashback: 0,
    transactionCount: 0,
    recentTransactions: [],
  });

  // 互動彈窗狀態
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [walletModalMode, setWalletModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showStatementModal, setShowStatementModal] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // 載入指定帳本的成員與統計
  const loadWalletDetails = async (walletId: string) => {
    try {
      const [membersData, summaryData] = await Promise.all([
        api.getWalletMembers(walletId),
        api.getWalletSummary(walletId),
      ]);
      setMembers(membersData);
      setSummary(summaryData);
    } catch (err) {
      console.error(err);
    }
  };

  // 載入所有帳本
  const loadWallets = async (preferredId?: string) => {
    setIsLoading(true);
    try {
      const data = await api.getWallets();
      setWallets(data);
      if (data.length > 0) {
        const targetId = preferredId || currentWalletId;
        const targetIdx = data.findIndex((w) => w.id === targetId);
        const resolvedIdx = targetIdx >= 0 ? targetIdx : 0;
        setCurrentIndex(resolvedIdx);
        await loadWalletDetails(data[resolvedIdx].id);
      }
    } catch (err: any) {
      setErrorMessage('載入帳本失敗');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWallets();
  }, []);

  const currentWallet = wallets[currentIndex] || wallets[0];
  const isCurrentActive = currentWallet?.id === currentWalletId;

  // 翻頁切換控制
  const handlePageTurn = async (newIdx: number) => {
    if (newIdx < 0 || newIdx >= wallets.length) return;
    setDirection(newIdx > currentIndex ? 1 : -1);
    setCurrentIndex(newIdx);
    await loadWalletDetails(wallets[newIdx].id);
  };

  // 建立新帳本
  const handleCreateWallet = async (name: string, isShared: boolean, isBillingEnabled: boolean, billingDay?: number) => {
    setActionLoading(true);
    setErrorMessage('');
    try {
      const created = await api.createWallet(getCurrentUserId(), name, isShared, isBillingEnabled, billingDay);
      setShowWalletModal(false);
      await loadWallets(created.id);
    } catch (err: any) {
      setErrorMessage(err.message || '建立帳本失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 編輯帳本名稱與結帳設定
  const handleEditWallet = async (name: string, isShared: boolean, isBillingEnabled: boolean, billingDay?: number) => {
    if (!currentWallet) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      await api.updateWallet(currentWallet.id, name, isShared, isBillingEnabled, billingDay);
      setShowWalletModal(false);
      await loadWallets(currentWallet.id);
    } catch (err: any) {
      setErrorMessage(err.message || '更新帳本失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 刪除帳本
  const handleDelete = async () => {
    if (!currentWallet) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      await api.deleteWallet(currentWallet.id, getCurrentUserId());
      setShowDeleteConfirm(false);
      await loadWallets();
    } catch (err: any) {
      setErrorMessage(err.message || '刪除帳本失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 加入帳本
  const handleJoin = async (inviteCode: string) => {
    setActionLoading(true);
    setErrorMessage('');
    try {
      const joined = await api.joinWallet(getCurrentUserId(), inviteCode);
      setShowJoinModal(false);
      await loadWallets(joined.id);
    } catch (err: any) {
      setErrorMessage(err.message || '加入帳本失敗，請確認邀請碼');
    } finally {
      setActionLoading(false);
    }
  };

  // 新增成員
  const handleAddMember = async (name: string, email: string, role: 'EDITOR' | 'VIEWER') => {
    if (!currentWallet) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      await api.addWalletMember(currentWallet.id, name, email, role);
      setShowAddMemberModal(false);
      await loadWalletDetails(currentWallet.id);
    } catch (err: any) {
      setErrorMessage(err.message || '新增成員失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 變更成員角色
  const handleRoleChange = async (memberId: string, role: string) => {
    if (!currentWallet) return;
    try {
      await api.updateWalletMemberRole(currentWallet.id, memberId, role);
      await loadWalletDetails(currentWallet.id);
    } catch (err: any) {
      setErrorMessage(err.message || '更改成員權限失敗');
    }
  };

  // 移除成員
  const handleRemoveMember = async (memberId: string) => {
    if (!currentWallet) return;
    try {
      await api.removeWalletMember(currentWallet.id, memberId);
      await loadWalletDetails(currentWallet.id);
    } catch (err: any) {
      setErrorMessage(err.message || '移除成員失敗');
    }
  };

  // 複製邀請碼
  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId('share-btn');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900">
      {/* 左右兩側直書裝飾標語 */}
      <motion.aside
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed left-6 top-1/2 -translate-y-1/2 z-20 pointer-events-none select-none flex-col items-center gap-6"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_10px_rgba(230,240,64,0.9)]" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          留白生活，螢光標記。
        </span>
        <div className="w-[1px] h-16 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-[10px] tracking-[0.3em] text-stone-400/60 dark:text-stone-600/80 [writing-mode:vertical-rl]">
          KIIRO ARCHIVE
        </span>
        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-stone-200/60 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border border-stone-300/40 dark:border-stone-700/60">
          {APP_VERSION}
        </span>
      </motion.aside>

      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          章節 01 / 06
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          生活帳本 · 篇章冊目
        </span>
      </motion.aside>

      <div className="w-full max-w-6xl xl:max-w-7xl ml-0 sm:ml-4 lg:ml-8 xl:ml-12 mr-auto px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 md:pt-12 pb-24">
        {/* 頂部索引與操作列 */}
        <header className="mb-8">
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Financial Folio
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                生活帳本冊目
              </h1>
              <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                編纂專屬生活帳本，多人即時協作與現金回饋自動試算
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowJoinModal(true)}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
              >
                <KeyRound className="w-3.5 h-3.5 stroke-[2]" />
                <span>加入帳本</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setWalletModalMode('CREATE');
                  setShowWalletModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>新建帳本</span>
              </motion.button>
            </div>
          </div>

          {/* 手機端精簡操作欄 */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                生活帳本
              </span>
              <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                {wallets.length} 冊
              </span>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowJoinModal(true)}
                className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                title="加入現有帳本"
              >
                <KeyRound size={14} />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setWalletModalMode('CREATE');
                  setShowWalletModal(true);
                }}
                className="px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Plus size={14} strokeWidth={2.5} />
                <span>新建</span>
              </motion.button>
            </div>
          </div>

          <WalletHeaderNav
            wallets={wallets}
            currentIndex={currentIndex}
            currentWalletId={currentWalletId}
            onPageTurn={handlePageTurn}
          />
        </header>

        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-8 p-3 text-xs tracking-wide bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-lg flex items-center justify-between"
          >
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')}>
              <X size={14} />
            </button>
          </motion.div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-6">
            <div className="lg:col-span-6 space-y-8 animate-pulse">
              <div className="h-6 w-24 bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="h-14 w-3/4 bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="space-y-4 pt-6">
                <div className="h-8 w-1/3 bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="h-20 w-full bg-stone-200 dark:bg-stone-800 rounded" />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-6 animate-pulse">
              <div className="h-6 w-32 bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="h-40 w-full bg-stone-200 dark:bg-stone-800 rounded" />
              <div className="h-40 w-full bg-stone-200 dark:bg-stone-800 rounded" />
            </div>
          </div>
        ) : !currentWallet ? (
          <div className="py-24 text-center">
            <p className="text-stone-400 font-normal tracking-widest text-sm mb-6">
              尚無任何建立的帳本冊目
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setWalletModalMode('CREATE');
                setShowWalletModal(true);
              }}
              className="px-6 py-2.5 rounded-full bg-stone-900 dark:bg-[#E6F040] text-stone-100 dark:text-stone-900 text-xs tracking-wider"
            >
              啟動你的第一本帳本
            </motion.button>
          </div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentWallet.id}
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start"
            >
              <div className="lg:col-span-5">
                <WalletDetailCard
                  wallet={currentWallet}
                  currentIndex={currentIndex}
                  isCurrentActive={isCurrentActive}
                  summary={summary}
                  copiedId={copiedId}
                  onSelectWallet={onSelectWallet}
                  onOpenEditModal={() => {
                    setWalletModalMode('EDIT');
                    setShowWalletModal(true);
                  }}
                  onOpenDeleteModal={() => setShowDeleteConfirm(true)}
                  onOpenStatementModal={() => setShowStatementModal(true)}
                  onNavigateToRecord={onNavigateToRecord}
                  onCopyInvite={handleCopy}
                />
              </div>

              <div className="lg:col-span-7">
                <WalletCollaboratorsPanel
                  members={members}
                  summary={summary}
                  onOpenAddMember={() => setShowAddMemberModal(true)}
                  onRoleChange={handleRoleChange}
                  onRemoveMember={handleRemoveMember}
                />
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <WalletModal
        isOpen={showWalletModal}
        mode={walletModalMode}
        targetWallet={currentWallet}
        isLoading={actionLoading}
        onClose={() => setShowWalletModal(false)}
        onSubmit={async (name, isShared, isBillingEnabled, billingDay) => {
          if (walletModalMode === 'CREATE') {
            await handleCreateWallet(name, isShared, isBillingEnabled, billingDay);
          } else {
            await handleEditWallet(name, isShared, isBillingEnabled, billingDay);
          }
        }}
      />

      <WalletStatementModal
        isOpen={showStatementModal}
        wallet={currentWallet}
        onClose={() => setShowStatementModal(false)}
      />

      <JoinWalletModal
        isOpen={showJoinModal}
        isLoading={actionLoading}
        onClose={() => setShowJoinModal(false)}
        onSubmit={handleJoin}
      />

      <AddMemberModal
        isOpen={showAddMemberModal}
        isLoading={actionLoading}
        onClose={() => setShowAddMemberModal(false)}
        onSubmit={handleAddMember}
      />

      <DeleteWalletModal
        isOpen={showDeleteConfirm}
        isLoading={actionLoading}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
