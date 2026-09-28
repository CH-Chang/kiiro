import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  Sparkles,
  Coins,
  Globe,
  Check,
  Edit2,
  Loader2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { APP_VERSION } from '../version.js';
import { api, UserProfile } from '../services/api.js';

interface SettingsPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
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

export const SettingsPage: React.FC<SettingsPageProps> = ({
  darkMode,
  onToggleDarkMode,
  onLogout,
}) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editName, setEditName] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // 載入使用者個人資料
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    api
      .getUserProfile()
      .then((data) => {
        if (isMounted) {
          setProfile(data);
          setEditName(data.displayName);
        }
      })
      .catch((err) => {
        console.error('Failed to load profile:', err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 更新顯示名稱
  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setIsUpdating(true);
    try {
      const updated = await api.updateUserProfile(editName.trim());
      setProfile(updated);
      setShowEditModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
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

      {/* 右側直書：系統設定章節標題（置於右上角，徹底避開右下角動態島 Navbar） */}
      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          章節 05 / 05
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          偏好策展 · 系統輯錄
        </span>
      </motion.aside>

      {/* 主內容區：偏左上自然鋪展，手機端 pt-16 操作優先無多餘大標題，電腦端 md:pt-12 大氣展卷 */}
      <div className="w-full max-w-6xl xl:max-w-7xl ml-0 sm:ml-4 lg:ml-8 xl:ml-12 mr-auto px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 md:pt-12 pb-14">
        {/* 頂部索引與操作列 */}
        <header className="mb-6 sm:mb-10">
          {/* 電腦端桌面專屬大標題（手機端由動態島接管，不佔用空間） */}
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Preferences & Identity
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                個人設定
              </h1>
            </div>

            {/* 功能快捷操作 */}
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowLogoutConfirm(true)}
                className="group inline-flex items-center gap-2 px-4 py-2 text-xs tracking-wider text-rose-500/80 hover:text-rose-600 transition-colors"
              >
                <LogOut size={13} className="text-rose-400 group-hover:translate-x-0.5 transition-transform" />
                <span>登出帳號</span>
              </motion.button>
            </div>
          </div>

          {/* 手機端專屬緊湊操作欄：操作優先 (Action First) */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <span className="text-xs tracking-wider text-stone-400 font-mono">
              SYSTEM IDENTITY
            </span>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs text-rose-500 border border-rose-200/60 dark:border-rose-900/60"
            >
              <LogOut size={11} />
              <span>登出</span>
            </motion.button>
          </div>
        </header>

        {/* 骨架屏載入動畫 vs 真實資料過渡 */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* 左欄骨架屏 */}
            <div className="lg:col-span-5 space-y-8 animate-pulse">
              <div>
                <div className="h-4 w-28 bg-stone-200 dark:bg-stone-800 rounded mb-4" />
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-full bg-stone-200 dark:bg-stone-800 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-7 w-36 bg-stone-200 dark:bg-stone-800 rounded" />
                    <div className="h-3.5 w-48 bg-stone-200 dark:bg-stone-800 rounded" />
                  </div>
                </div>
                <div className="h-4 w-40 bg-stone-200 dark:bg-stone-800 rounded mt-5" />
              </div>

              <div className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60 space-y-4">
                <div className="h-4 w-32 bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="h-3 w-3/4 bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="h-20 bg-stone-200 dark:bg-stone-800 rounded-xl" />
                  <div className="h-20 bg-stone-200 dark:bg-stone-800 rounded-xl" />
                </div>
              </div>
            </div>

            {/* 右欄骨架屏 */}
            <div className="lg:col-span-7 space-y-8 lg:pl-8 lg:border-l border-stone-200/50 dark:border-stone-800/60 animate-pulse">
              <div className="flex gap-3">
                <div className="h-8 w-28 bg-stone-200 dark:bg-stone-800 rounded-full" />
                <div className="h-8 w-32 bg-stone-200 dark:bg-stone-800 rounded-full" />
                <div className="h-8 w-32 bg-stone-200 dark:bg-stone-800 rounded-full" />
              </div>

              <div className="space-y-4 pt-4">
                <div className="h-4 w-36 bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="h-10 w-full bg-stone-200 dark:bg-stone-800 rounded-xl" />
                <div className="h-10 w-full bg-stone-200 dark:bg-stone-800 rounded-xl" />
              </div>

              <div className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60 space-y-3">
                <div className="h-4 w-36 bg-stone-200 dark:bg-stone-800 rounded" />
                <div className="h-24 w-full bg-stone-200 dark:bg-stone-800 rounded-xl" />
              </div>
            </div>
          </div>
        ) : (
          /* 雙欄主展幅（5 : 7 黃金比例，跳脫一框一框死板容器） */
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start"
          >
            {/* ================= 左欄：個人身份檔案與視覺主題（無界大器排版） ================= */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-10">
              {/* 1. 使用者個人識別 */}
              <motion.div variants={itemVariants}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs tracking-widest text-stone-400 dark:text-stone-400 font-medium">
                    NO. 01
                  </span>
                  <span className="w-1 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
                  <span className="text-xs tracking-widest text-stone-500 dark:text-stone-400 uppercase">
                    Profile & Credentials
                  </span>
                </div>

                {/* 使用者姓名與頭像（無生硬卡片，純粹優雅呈現） */}
                <div className="flex items-center gap-5">
                  <div className="relative group">
                    <div className="w-16 h-16 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 flex items-center justify-center text-xl font-normal tracking-wide shadow-sm">
                      {(profile?.displayName || 'A').slice(0, 1).toUpperCase()}
                    </div>
                    {profile?.isGoogleLinked && (
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#E6F040] border-2 border-white dark:border-stone-900 flex items-center justify-center">
                        <Check size={10} className="text-stone-900" />
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="group relative inline-flex items-center gap-2">
                      <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-stone-900 dark:text-stone-50">
                        {profile?.displayName || 'Alex Chang'}
                      </h2>
                      <button
                        onClick={() => {
                          setEditName(profile?.displayName || '');
                          setShowEditModal(true);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-stone-400 hover:text-stone-800 dark:hover:text-stone-100 transition-opacity"
                        title="編輯稱謂"
                      >
                        <Edit2 size={13} />
                      </button>
                    </div>
                    {/* 螢光微光標記條 */}
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.2, duration: 0.45, ease: 'easeOut' }}
                      style={{ originX: 0 }}
                      className="mt-1 h-[2px] w-16 bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.6)]"
                    />
                    <div className="text-xs text-stone-400 mt-1">
                      {profile?.email || 'alex.chang@kiiro.app'}
                    </div>
                  </div>
                </div>

                {/* 安全憑證狀態 */}
                <div className="flex items-center gap-2 mt-5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium tracking-wider">
                    <ShieldCheck size={14} />
                    <span>Google 帳戶已安全驗證</span>
                  </span>
                  <span className="text-stone-300 dark:text-stone-700">|</span>
                  <span className="text-xs text-stone-400">
                    創立者身分
                  </span>
                </div>
              </motion.div>

              {/* 2. 外觀視覺風格切換 */}
              <motion.div
                variants={itemVariants}
                className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60"
              >
                <div className="text-xs uppercase tracking-[0.2em] text-stone-400 dark:text-stone-400 mb-3 font-medium">
                  Theme Aesthetics · 介面外觀風格
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 mb-5 leading-relaxed">
                  在清爽澄淨的和紙淺色，與沉穩內斂的石墨深色之間自由切換。
                </p>

                {/* 雙風格切換卡（跳脫粗糙邊框，精美微互動） */}
                <div className="grid grid-cols-2 gap-4">
                  {/* 淺色和紙模式 */}
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (darkMode) onToggleDarkMode();
                    }}
                    className={`p-4 rounded-xl text-left transition-all relative ${
                      !darkMode
                        ? 'bg-stone-100 dark:bg-stone-800/80 shadow-sm border border-stone-300/80 dark:border-stone-700'
                        : 'border border-stone-200/60 dark:border-stone-800/80 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Sun size={16} className={!darkMode ? 'text-amber-500' : 'text-stone-400'} />
                      {!darkMode && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040]" />
                      )}
                    </div>
                    <div className="text-xs font-medium text-stone-900 dark:text-stone-100">
                      和紙淺色
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5">
                      Kinari Paper
                    </div>
                  </motion.button>

                  {/* 深色護眼模式 */}
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      if (!darkMode) onToggleDarkMode();
                    }}
                    className={`p-4 rounded-xl text-left transition-all relative ${
                      darkMode
                        ? 'bg-stone-800 text-stone-100 shadow-sm border border-stone-700'
                        : 'border border-stone-200/60 dark:border-stone-800/80 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Moon size={16} className={darkMode ? 'text-[#E6F040]' : 'text-stone-400'} />
                      {darkMode && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040]" />
                      )}
                    </div>
                    <div className="text-xs font-medium text-stone-900 dark:text-stone-100">
                      石墨深色
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5">
                      Charcoal Night
                    </div>
                  </motion.button>
                </div>
              </motion.div>

              {/* 3. 系統識別與快速登出 */}
              <motion.div variants={itemVariants} className="pt-2">
                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowLogoutConfirm(true)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-stone-200 dark:border-stone-800 hover:border-rose-400 dark:hover:border-rose-600 text-stone-600 dark:text-stone-300 hover:text-rose-500 text-xs transition-colors"
                >
                  <LogOut size={13} />
                  <span>登出當前 Google 帳戶</span>
                </motion.button>
              </motion.div>
            </div>

            {/* ================= 右欄：生活紀實偏好與品牌展卷（佔 7 格豐富大方） ================= */}
            <div className="lg:col-span-7 space-y-10 lg:pl-8 lg:border-l border-stone-200/50 dark:border-stone-800/60">
              {/* 狀態微膠囊群 */}
              <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040]" />
                  <span>帳戶狀態良好</span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
                  <Globe size={12} className="text-stone-400" />
                  <span>繁體中文 (台灣)</span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100/70 dark:bg-stone-800/60 text-xs text-stone-600 dark:text-stone-300">
                  <ShieldCheck size={12} className="text-stone-400" />
                  <span>雲端端對端同步</span>
                </div>
              </motion.div>

              {/* 1. 貨幣與記帳偏好 */}
              <motion.div variants={itemVariants}>
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200/40 dark:border-stone-800/40">
                  <div className="flex items-center gap-2">
                    <Coins size={14} className="text-stone-400" />
                    <h3 className="text-xs uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400 font-medium">
                      Accounting Standards · 計量標準
                    </h3>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-stone-800 dark:text-stone-200 font-normal">
                        基準貨幣
                      </span>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        所有統計與消費總覽之計量基準單位
                      </p>
                    </div>
                    {/* 僅金額/幣別保留 font-mono */}
                    <span className="font-mono text-stone-900 dark:text-stone-100 font-medium px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800">
                      TWD (NT$)
                    </span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-stone-800 dark:text-stone-200 font-normal">
                        海外交易匯率折算
                      </span>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        登記日幣/美元等外幣時自動換算回饋基準
                      </p>
                    </div>
                    <span className="text-stone-500 dark:text-stone-400">
                      自動同步即時匯率
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* 2. 關於品牌策展 (Editorial Brand Statement) */}
              <motion.div
                variants={itemVariants}
                className="pt-6 border-t border-stone-200/50 dark:border-stone-800/60 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-[#E6F040]" />
                  <h3 className="text-xs uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400 font-medium">
                    Philosophy · 品牌精神與設計宣言
                  </h3>
                </div>

                <div className="p-5 rounded-xl bg-stone-50/70 dark:bg-stone-800/40 border border-stone-200/50 dark:border-stone-800/60">
                  <div className="text-sm font-light text-stone-900 dark:text-stone-100 leading-relaxed mb-2">
                    「 留白生活，螢光標記。 」
                  </div>
                  <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                    KIIRO
                    源於日文「黃色」，象徵生活中的一抹亮點。我們將留白的極簡美學與智慧精算深度融合，讓每一次金流紀錄，都成為條理分明、秩序自在的生活策展。
                  </p>

                  <div className="mt-4 pt-3 border-t border-stone-200/40 dark:border-stone-700/40 flex items-center justify-between text-[11px] text-stone-400">
                    <span>KIIRO LEDGER ARCHIVE · NO.05</span>
                    {/* 版本號保留 font-mono */}
                    <span className="font-mono">{APP_VERSION}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </div>

      {/* 修改稱謂彈窗 */}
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
              className="relative w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10"
            >
              <h3 className="text-lg font-normal mb-1 text-stone-900 dark:text-stone-50">
                修改個人稱謂
              </h3>
              <p className="text-xs text-stone-400 mb-5">
                此名稱將顯示於帳本協作成員清單中。
              </p>
              <form onSubmit={handleUpdateName} className="space-y-4">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="輸入顯示名稱"
                  autoFocus
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm focus:outline-none focus:border-[#E6F040]"
                />
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 text-xs text-stone-500"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating || !editName.trim()}
                    className="px-5 py-2 rounded-full bg-stone-900 text-stone-50 dark:bg-stone-100 dark:text-stone-900 text-xs font-medium flex items-center gap-1.5"
                  >
                    {isUpdating && <Loader2 size={12} className="animate-spin" />}
                    <span>儲存</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 登出確認彈窗 */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="relative w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl z-10 text-center"
            >
              <h3 className="text-lg font-normal mb-2 text-stone-900 dark:text-stone-50">
                確定要登出 KIIRO 帳戶？
              </h3>
              <p className="text-xs text-stone-400 mb-6">
                登出後本機的快速存取憑證將被移除，您可隨時透過 Google 帳號再次登入。
              </p>
              <div className="flex items-center justify-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-4 py-2 text-xs text-stone-500"
                >
                  取消
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onLogout}
                  className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
                >
                  確認登出
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
