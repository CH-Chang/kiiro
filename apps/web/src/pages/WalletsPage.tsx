import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  Plus,
  KeyRound,
  Copy,
  Check,
  X,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  Loader2,
  ShieldCheck,
  Eye,
  PenTool,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Wallet, WalletMemberInfo, WalletSummary } from '../services/api.js';
import { APP_VERSION } from '../version.js';

interface WalletsPageProps {
  currentWalletId: string;
  onSelectWallet: (id: string) => void;
  onNavigateToRecord?: (walletId: string) => void;
}

// 容器階梯入場動態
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

// 子項目浮現動態
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 380,
      damping: 28,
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
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  // 表單資料
  const [newWalletName, setNewWalletName] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [editName, setEditName] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // 新增成員表單
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');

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
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWalletName.trim()) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      const created = await api.createWallet('default-user', newWalletName.trim(), isShared);
      setNewWalletName('');
      setShowCreateModal(false);
      await loadWallets(created.id);
    } catch (err: any) {
      setErrorMessage(err.message || '建立帳本失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 編輯帳本名稱
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWallet || !editName.trim()) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      await api.updateWallet(currentWallet.id, editName.trim());
      setShowEditModal(false);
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
      await api.deleteWallet(currentWallet.id, 'default-user');
      setShowDeleteConfirm(false);
      await loadWallets();
    } catch (err: any) {
      setErrorMessage(err.message || '刪除帳本失敗');
    } finally {
      setActionLoading(false);
    }
  };

  // 加入帳本
  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      const joined = await api.joinWallet('default-user', inviteInput.trim());
      setInviteInput('');
      setShowJoinModal(false);
      await loadWallets(joined.id);
    } catch (err: any) {
      setErrorMessage(err.message || '加入帳本失敗，請確認邀請碼');
    } finally {
      setActionLoading(false);
    }
  };

  // 新增成員
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWallet || !newMemberName.trim() || !newMemberEmail.trim()) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      await api.addWalletMember(
        currentWallet.id,
        newMemberName.trim(),
        newMemberEmail.trim(),
        newMemberRole,
      );
      setNewMemberName('');
      setNewMemberEmail('');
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
  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900">
      {/* 左右兩側直書裝飾標語 (Editorial Vertical Typography) */}
      {/* 左側直書：品牌精神標語 */}
      <motion.aside
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed left-6 top-1/2 -translate-y-1/2 z-20 pointer-events-none select-none flex-col items-center gap-6"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_10px_rgba(230,240,64,0.9)]" />
        <span
          className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]"
        >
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

      {/* 右側直書：策展篇章序號與副標（置於右上角，徹底避開右下角動態島 Navbar） */}
      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          {wallets.length > 0
            ? `篇章 0${currentIndex + 1} / 0${wallets.length}`
            : '無冊本'}
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span
          className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]"
        >
          日常策展 · 帳本輯錄
        </span>
      </motion.aside>

      {/* 主內容區：偏左上自然鋪展，手機端 pt-16 操作優先無多餘大標題，電腦端 md:pt-12 大氣展卷 */}
      <div className="w-full max-w-6xl xl:max-w-7xl ml-0 sm:ml-4 lg:ml-8 xl:ml-12 mr-auto px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 md:pt-12 pb-14">
        {/* 頂部索引與操作列 */}
        <header className="mb-6 sm:mb-10">
          {/* 電腦端桌面專屬大標題（手機端由頂部動態島接管，不浪費螢幕垂直空間） */}
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Curated Ledgers
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                帳本輯錄
              </h1>
            </div>

            {/* 功能快捷操作 */}
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowJoinModal(true)}
                className="group inline-flex items-center gap-2 px-4 py-2 text-xs tracking-wider text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors"
              >
                <KeyRound size={13} className="text-stone-400 group-hover:text-[#E6F040] transition-colors" />
                <span>加入邀請</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setNewWalletName('');
                  setShowCreateModal(true);
                }}
                className="group relative inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 text-xs font-medium tracking-wide shadow-sm transition-all"
              >
                <Plus size={14} className="text-[#E6F040] dark:text-stone-900" />
                <span>新建冊本</span>
              </motion.button>
            </div>
          </div>

          {/* 手機端專屬緊湊操作欄：操作優先 (Action First) */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <span className="text-xs tracking-wider text-stone-400 font-mono">
              FOLIO 0{currentIndex + 1} / 0{wallets.length}
            </span>
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setShowJoinModal(true)}
                className="px-2.5 py-1 rounded-full text-xs text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800"
              >
                加入
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  setNewWalletName('');
                  setShowCreateModal(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium"
              >
                <Plus size={12} className="text-[#E6F040] dark:text-stone-900" />
                <span>新建</span>
              </motion.button>
            </div>
          </div>

          {/* 橫向篇章書籤切換（純粹優雅的導軌切換，帶 hover 與 tap 動畫） */}
          {wallets.length > 0 && (
            <div className="flex items-center justify-between gap-4 mt-6 overflow-x-auto no-scrollbar py-1">
              <div className="flex items-center gap-6">
                {wallets.map((w, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <motion.button
                      key={w.id}
                      onClick={() => handlePageTurn(idx)}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      className={`relative pb-2.5 text-sm tracking-wide transition-colors whitespace-nowrap flex items-center gap-2 ${
                        active
                          ? 'font-medium text-stone-900 dark:text-white'
                          : 'text-stone-400 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                      }`}
                    >
                      <span className="text-xs opacity-60">0{idx + 1}</span>
                      <span>{w.name}</span>
                      {w.id === currentWalletId && (
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E6F040]" />
                      )}
                      {active && (
                        <motion.div
                          layoutId="activeFolioIndicator"
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-stone-900 dark:bg-[#E6F040]"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* 上下一冊翻閱按鈕 */}
              <div className="hidden sm:flex items-center gap-1 text-stone-400">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handlePageTurn(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="p-1.5 hover:text-stone-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                  aria-label="前一本帳本"
                >
                  <ChevronLeft size={18} />
                </motion.button>
                <span className="text-xs tracking-widest px-2 font-medium">
                  0{currentIndex + 1} / 0{wallets.length}
                </span>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handlePageTurn(currentIndex + 1)}
                  disabled={currentIndex === wallets.length - 1}
                  className="p-1.5 hover:text-stone-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                  aria-label="後一本帳本"
                >
                  <ChevronRight size={18} />
                </motion.button>
              </div>
            </div>
          )}
        </header>

        {/* 錯誤反饋 */}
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

        {/* 內容區：骨架載入中 vs 無界展卷 */}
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
                setNewWalletName('');
                setShowCreateModal(true);
              }}
              className="px-6 py-2.5 rounded-full bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 text-xs tracking-wider"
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
              {/* ================= 左欄：帳本靈魂、總額、主行動（無框大器設計） ================= */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-10">
                {/* 冊本編號與類型標籤 */}
                <motion.div variants={itemVariants}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-xs tracking-widest text-stone-400 dark:text-stone-400 font-medium">
                      NO. 0{currentIndex + 1}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
                    <span className="text-xs tracking-widest text-stone-500 dark:text-stone-400 uppercase">
                      {currentWallet.isShared ? 'Shared Ledger · 共同維護' : 'Private Ledger · 個人專屬'}
                    </span>
                  </div>

                  {/* 帳本名稱：稍微加粗沉穩有份量 + 螢光醒目標記底線擦亮動態 */}
                  <div className="group relative inline-block">
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-stone-900 dark:text-stone-50 leading-tight">
                      {currentWallet.name}
                    </h2>
                    {/* 螢光微光標記條：擦亮展開動態 */}
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
                      style={{ originX: 0 }}
                      className="mt-2.5 h-[3px] w-28 bg-[#E6F040] shadow-[0_0_12px_rgba(230,240,64,0.7)]"
                    />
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
                        onClick={() => onSelectWallet(currentWallet.id)}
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
                      onClick={() => {
                        setEditName(currentWallet.name);
                        setShowEditModal(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
                      title="重命名帳本"
                    >
                      <Edit3 size={12} />
                      <span>重新命名</span>
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowDeleteConfirm(true)}
                      className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors ml-auto"
                      title="刪除帳本"
                    >
                      <Trash2 size={12} />
                      <span>封存移除</span>
                    </motion.button>
                  </div>
                </motion.div>

                {/* 累計開銷與現金回饋（僅金額保留 font-mono） */}
                <motion.div
                  variants={itemVariants}
                  className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60"
                >
                  <div className="space-y-6">
                    {/* 總開銷 */}
                    <div>
                      <div className="text-xs uppercase tracking-[0.2em] text-stone-400 dark:text-stone-400 mb-1">
                        Total Expenditures · 本冊累積支出
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs text-stone-400 dark:text-stone-400">NT$</span>
                        <span className="text-4xl sm:text-5xl font-normal tracking-tight font-mono text-stone-900 dark:text-stone-100">
                          {summary.totalSpent.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* 雙欄數據小計：回饋與筆數 */}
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
                          {summary.transactionCount}{' '}
                          <span className="text-xs text-stone-400 font-normal">筆記帳</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* 記一筆到此帳本 —— 核心行動按鈕（帶微動態反饋） */}
                <motion.div
                  variants={itemVariants}
                  className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
                >
                  {onNavigateToRecord && (
                    <motion.button
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onNavigateToRecord(currentWallet.id)}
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

                  {/* 邀請碼分享鈕 */}
                  <motion.button
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleCopy(currentWallet.id, 'share-btn')}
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

              {/* ================= 右欄：成員協作與近期流水（無界通透清單，佔 7 格豐富大方） ================= */}
              <div className="lg:col-span-7 space-y-10 lg:pl-8 lg:border-l border-stone-200/50 dark:border-stone-800/60">
                {/* 冊本狀態條（增添右側層次感，不再空洞） */}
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
                      onClick={() => setShowAddMemberModal(true)}
                      className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
                    >
                      <UserPlus size={12} />
                      <span>新增成員</span>
                    </motion.button>
                  </div>

                  {/* 成員列表（無框優雅排印，帶 hover 位移） */}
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
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E6F040]/30 text-stone-800 dark:text-[#E6F040] font-medium">
                                    OWNER
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 truncate">
                                {m.email}
                              </div>
                            </div>
                          </div>

                          {/* 角色權限選單 */}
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
                                  onChange={(e) => handleRoleChange(m.id, e.target.value)}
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
                                  onClick={() => handleRemoveMember(m.id)}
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
                            <span className="text-[11px] text-stone-400">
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
                          {/* 僅金額保留 font-mono */}
                          <span className="font-mono text-stone-900 dark:text-stone-100 font-medium">
                            -NT$ {tx.amount.toLocaleString()}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* ================= 簡約浮動彈窗 (Modals) ================= */}

      {/* 新建帳本彈窗 */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xl z-10"
            >
              <h3 className="text-xl font-normal tracking-tight mb-2">新建帳本冊目</h3>
              <p className="text-xs text-stone-400 mb-6">
                CREATE A NEW FINANCIAL ARCHIVE
              </p>

              <form onSubmit={handleCreate} className="space-y-5">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                    帳本命名
                  </label>
                  <input
                    type="text"
                    value={newWalletName}
                    onChange={(e) => setNewWalletName(e.target.value)}
                    placeholder="例如：2026 東京春櫻、日常居所生活"
                    autoFocus
                    required
                    className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040] transition-colors"
                  />
                </div>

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

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-stone-100 dark:border-stone-800">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-xs text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    disabled={actionLoading || !newWalletName.trim()}
                    className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2"
                  >
                    {actionLoading && <Loader2 size={13} className="animate-spin" />}
                    <span>確認建立</span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 編輯名稱彈窗 */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10"
            >
              <h3 className="text-xl font-normal tracking-tight mb-6">修改帳本名稱</h3>
              <form onSubmit={handleEdit} className="space-y-4">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                  required
                  className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040]"
                />
                <div className="flex items-center justify-end gap-3 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 text-xs text-stone-500"
                  >
                    取消
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    disabled={actionLoading || !editName.trim()}
                    className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium"
                  >
                    {actionLoading && <Loader2 size={13} className="animate-spin mr-1" />}
                    儲存更新
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 加入帳本彈窗 */}
      <AnimatePresence>
        {showJoinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowJoinModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10"
            >
              <h3 className="text-xl font-normal tracking-tight mb-2">加入已有帳本</h3>
              <p className="text-xs text-stone-400 mb-6">
                ENTER INVITE CODE TO JOIN
              </p>
              <form onSubmit={handleJoin} className="space-y-4">
                <input
                  type="text"
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder="輸入帳本專屬邀請碼"
                  autoFocus
                  required
                  className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040]"
                />
                <div className="flex items-center justify-end gap-3 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setShowJoinModal(false)}
                    className="px-4 py-2 text-xs text-stone-500"
                  >
                    取消
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    disabled={actionLoading || !inviteInput.trim()}
                    className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium"
                  >
                    {actionLoading && <Loader2 size={13} className="animate-spin mr-1" />}
                    加入
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 新增協作成員彈窗 */}
      <AnimatePresence>
        {showAddMemberModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddMemberModal(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-md p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10"
            >
              <h3 className="text-xl font-normal tracking-tight mb-2">邀請新協作者</h3>
              <p className="text-xs text-stone-400 mb-6">
                INVITE COLLABORATOR
              </p>
              <form onSubmit={handleAddMember} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                    成員名稱
                  </label>
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="例如：Alex"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-stone-500 mb-2">
                    電子郵件
                  </label>
                  <input
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="alex@example.com"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040]"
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
                      onClick={() => setNewMemberRole('EDITOR')}
                      className={`p-3 rounded-xl border text-xs text-left transition-all ${
                        newMemberRole === 'EDITOR'
                          ? 'border-[#E6F040] bg-[#E6F040]/10 font-medium'
                          : 'border-stone-200 dark:border-stone-700 opacity-60'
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
                      onClick={() => setNewMemberRole('VIEWER')}
                      className={`p-3 rounded-xl border text-xs text-left transition-all ${
                        newMemberRole === 'VIEWER'
                          ? 'border-[#E6F040] bg-[#E6F040]/10 font-medium'
                          : 'border-stone-200 dark:border-stone-700 opacity-60'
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

                <div className="flex items-center justify-end gap-3 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setShowAddMemberModal(false)}
                    className="px-4 py-2 text-xs text-stone-500"
                  >
                    取消
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    disabled={actionLoading || !newMemberName.trim()}
                    className="px-5 py-2.5 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium"
                  >
                    {actionLoading && <Loader2 size={13} className="animate-spin mr-1" />}
                    確認加入
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 刪除確認彈窗 */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10 text-center"
            >
              <h3 className="text-lg font-normal mb-2">確定要封存移除此帳本？</h3>
              <p className="text-xs text-stone-400 mb-6">
                帳本內所有關聯收支紀實將被封存，本操作無法復原。
              </p>
              <div className="flex items-center justify-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-xs text-stone-500"
                >
                  取消
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleDelete}
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
                >
                  {actionLoading ? '刪除中...' : '確認刪除'}
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
