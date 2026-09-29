import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  CreditCard,
  Database,
  Layers,
  BookOpen,
  Settings,
  Plus,
  ChevronDown,
  Sun,
  Moon,
  X,
  Check,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { WalletOption } from './Header.js';
import { APP_VERSION } from '../version.js';

export type NavTab = 'calendar' | 'cards' | 'catalog' | 'record' | 'channels' | 'wallets' | 'settings';

interface DynamicIslandNavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  wallets: WalletOption[];
  currentWalletId: string;
  onSelectWallet: (id: string) => void;
}

export const DynamicIslandNavbar: React.FC<DynamicIslandNavbarProps> = ({
  currentTab,
  onSelectTab,
  darkMode,
  onToggleDarkMode,
  wallets,
  currentWalletId,
  onSelectWallet,
}) => {
  const [hasAppeared, setHasAppeared] = useState(false);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [showWalletMenu, setShowWalletMenu] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentWallet = wallets.find((w) => w.id === currentWalletId) || wallets[0];

  // 出現動畫序列：先展示 Logo + KIIRO 小膠囊，750ms 後向左右流暢展開膠囊
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasAppeared(true);
    }, 750);
    return () => clearTimeout(timer);
  }, []);

  // 點擊外面自動收合
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsMobileExpanded(false);
        setShowWalletMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: { key: NavTab; label: string; icon: any }[] = [
    { key: 'calendar', label: '日曆記帳', icon: Calendar },
    { key: 'cards', label: '我的卡夾', icon: CreditCard },
    { key: 'catalog', label: '卡片資料庫', icon: Database },
    { key: 'channels', label: '通路與活動', icon: Layers },
    { key: 'wallets', label: '帳本管理', icon: BookOpen },
    { key: 'settings', label: '個人設定', icon: Settings },
  ];

  const currentTabLabel =
    currentTab === 'record'
      ? '記錄支出'
      : navItems.find((n) => n.key === currentTab)?.label || '日曆記帳';

  const handleTabClick = (key: NavTab) => {
    onSelectTab(key);
    setIsMobileExpanded(false);
    setShowWalletMenu(false);
  };

  return (
    <div ref={containerRef}>
      {/* =========================================================================
          1. 手機端視圖 (md:hidden)
          進場流程：頂部中央先亮出 Logo + KIIRO 小膠囊，隨後左右彈性展開
         ========================================================================= */}
      <div className="md:hidden fixed top-3 left-0 right-0 z-50 flex justify-center px-3 pointer-events-none">
        <motion.div
          layout
          transition={{
            type: 'spring',
            stiffness: 350,
            damping: 28,
            mass: 0.8,
          }}
          className={`pointer-events-auto relative overflow-hidden ios-glass transition-colors duration-300 ${
            !hasAppeared
              ? 'w-auto rounded-full py-1.5 px-4'
              : isMobileExpanded
              ? 'w-[92vw] max-w-sm rounded-[26px] p-4'
              : 'w-auto rounded-full py-1.5 px-3'
          }`}
        >
          {/* 反光掃描動畫 */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none -z-10"
            initial={{ x: '-120%', opacity: 0 }}
            animate={{
              x: ['-120%', '160%'],
              opacity: [0, 0.45, 0],
            }}
            transition={{
              repeat: Infinity,
              repeatDelay: 6,
              duration: 2.2,
              ease: 'easeInOut',
            }}
          >
            <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-white/40 dark:via-white/15 to-transparent skew-x-[-25deg]" />
          </motion.div>

          <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-white/70 dark:via-white/20 to-transparent pointer-events-none" />

          {/* 階段 1：進場先顯示 Logo + KIIRO 初始膠囊 */}
          {!hasAppeared ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2 h-9"
            >
              <div className="w-6 h-6 rounded-lg bg-acid flex items-center justify-center font-black text-xs text-black shadow-[0_0_10px_#EAFF00]">
                K
              </div>
              <span className="font-extrabold text-sm tracking-wider text-neutral-900 dark:text-white">
                KIIRO
              </span>
            </motion.div>
          ) : (
            /* 階段 2：左右展開後的手機動態島 */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              {/* 常駐頂列 */}
              <div className="flex items-center justify-between gap-2.5 h-9">
                <button
                  type="button"
                  onClick={() => setIsMobileExpanded(!isMobileExpanded)}
                  className="flex items-center gap-2 text-left py-1 flex-1 cursor-pointer"
                >
                  <div className="relative flex items-center justify-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-acid shadow-[0_0_8px_#EAFF00]" />
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-acid opacity-40" />
                  </div>

                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <span className="text-xs font-bold tracking-tight text-neutral-900 dark:text-white truncate">
                      {currentTabLabel}
                    </span>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate max-w-[85px]">
                      • {currentWallet?.name}
                    </span>
                  </div>

                  <motion.div
                    animate={{ rotate: isMobileExpanded ? 180 : 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="w-5 h-5 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center ml-0.5 shrink-0"
                  >
                    <ChevronDown className="w-3 h-3 text-neutral-600 dark:text-neutral-300" />
                  </motion.div>
                </button>

                {isMobileExpanded ? (
                  <motion.button
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    onClick={() => setIsMobileExpanded(false)}
                    className="w-7 h-7 rounded-full bg-black/5 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleTabClick('record')}
                    className="w-7 h-7 rounded-full bg-acid text-black flex items-center justify-center font-bold shadow-[0_0_10px_#EAFF00] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
                    title="快速記帳"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                  </motion.button>
                )}
              </div>

              {/* 下展開功能區 */}
              <motion.div
                initial={false}
                animate={{
                  height: isMobileExpanded ? 'auto' : 0,
                  opacity: isMobileExpanded ? 1 : 0,
                  marginTop: isMobileExpanded ? 12 : 0,
                }}
                transition={{
                  height: { type: 'spring', stiffness: 360, damping: 28 },
                  opacity: { duration: isMobileExpanded ? 0.22 : 0.14 },
                  marginTop: { duration: 0.2 },
                }}
                className="overflow-hidden space-y-3.5"
              >
                {/* 帳本切換 */}
                <div className="flex items-center justify-between pb-2.5 border-b border-black/5 dark:border-white/10 pt-1">
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    目前記帳本
                  </span>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowWalletMenu(!showWalletMenu)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/5 dark:bg-white/10 border border-black/5 dark:border-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-acid" />
                      <span className="truncate max-w-[130px]">{currentWallet?.name}</span>
                      <ChevronDown className="w-3 h-3 text-neutral-400" />
                    </button>

                    {showWalletMenu && (
                      <div className="absolute top-9 right-0 w-52 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-neutral-200 dark:border-white/15 shadow-xl p-1 z-50 text-xs">
                        {wallets.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              onSelectWallet(w.id);
                              setShowWalletMenu(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors ${
                              w.id === currentWalletId
                                ? 'bg-neutral-100 dark:bg-white/15 text-neutral-900 dark:text-white font-bold'
                                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{w.name}</span>
                            {w.id === currentWalletId && (
                              <Check className="w-3.5 h-3.5 text-neutral-900 dark:text-acid" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 快速記一筆大按鈕 */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleTabClick('record')}
                  className="w-full py-3 px-4 rounded-2xl bg-acid hover:opacity-95 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(234,255,0,0.35)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>記錄新支出</span>
                </motion.button>

                {/* 導覽網格 */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentTab === item.key;
                    return (
                      <motion.button
                        key={item.key}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleTabClick(item.key)}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-bold shadow-xs border-transparent'
                            : 'bg-black/[0.03] dark:bg-white/5 border-black/5 dark:border-white/5 text-neutral-700 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${
                            isActive
                              ? 'text-acid dark:text-neutral-900'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        />
                        <span>{item.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* 外觀主題 */}
                <div className="pt-2 border-t border-black/5 dark:border-white/10 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 px-1">
                  <span>外觀風格</span>
                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                  >
                    {darkMode ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-acid" />
                        <span>切換為淺色</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5 text-neutral-700" />
                        <span>切換為深色</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 底部版本標籤 */}
                <div className="pt-1.5 flex items-center justify-between text-[10px] text-neutral-400 px-1 font-mono">
                  <span>KIIRO ARCHIVE</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300">
                    {APP_VERSION}
                  </span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* =========================================================================
          2. 電腦端視圖 (hidden md:block)
          進場流程：右下角先顯示 Logo + KIIRO 緊湊膠囊，隨後左右與縱向舒展為垂直島體
         ========================================================================= */}
      <div className="hidden md:block fixed bottom-6 right-6 z-50 pointer-events-none">
        <motion.div
          layout
          transition={{
            type: 'spring',
            stiffness: 340,
            damping: 26,
            mass: 0.85,
          }}
          className={`pointer-events-auto relative overflow-hidden ios-glass transition-colors duration-300 ${
            !hasAppeared
              ? 'w-auto rounded-full py-1.5 px-4'
              : isDesktopCollapsed
              ? 'w-14 rounded-full p-2'
              : 'w-56 rounded-[28px] p-3.5'
          }`}
        >
          {/* 反光掃描動畫 (Specular Light Reflection) */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none -z-10"
            initial={{ x: '-120%', opacity: 0 }}
            animate={{
              x: ['-120%', '160%'],
              opacity: [0, 0.4, 0],
            }}
            transition={{
              repeat: Infinity,
              repeatDelay: 8,
              duration: 2.5,
              ease: 'easeInOut',
            }}
          >
            <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/35 dark:via-white/12 to-transparent skew-x-[-25deg]" />
          </motion.div>

          {/* 頂部高光微線 */}
          <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-white/80 dark:via-white/20 to-transparent pointer-events-none" />

          {/* 階段 1：進場先顯示 Logo + KIIRO 初始小膠囊 */}
          {!hasAppeared ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2.5 py-0.5"
            >
              <div className="w-6 h-6 rounded-lg bg-acid flex items-center justify-center font-black text-xs text-black shadow-[0_0_10px_#EAFF00]">
                K
              </div>
              <span className="font-extrabold text-sm tracking-wider text-neutral-900 dark:text-white">
                KIIRO
              </span>
            </motion.div>
          ) : isDesktopCollapsed ? (
            /* --- 電腦端：收合迷你圖示態 --- */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-3 py-1"
            >
              <button
                type="button"
                onClick={() => setIsDesktopCollapsed(false)}
                className="w-10 h-10 rounded-full bg-acid text-black flex items-center justify-center font-black shadow-[0_0_12px_#EAFF00] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                title="展開導覽列"
              >
                K
              </button>

              <button
                type="button"
                onClick={() => handleTabClick('record')}
                className="w-9 h-9 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center shadow hover:scale-105 transition-transform cursor-pointer"
                title="快速記帳"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>

              <button
                type="button"
                onClick={() => setIsDesktopCollapsed(false)}
                className="p-1.5 rounded-full text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                title="展開選單"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            /* 階段 2：左右與縱向展開後的主要島體（垂直佈局、文字橫排） */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.28, delay: 0.05 }}
              className="flex flex-col space-y-3"
            >
              {/* 1. 島頂：Logo、版本標籤與收折控制 */}
              <div className="flex items-center justify-between pb-2.5 border-b border-black/5 dark:border-white/10 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-acid flex items-center justify-center font-black text-xs text-black shadow-[0_0_8px_#EAFF00]">
                    K
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs tracking-tight text-neutral-900 dark:text-white leading-none">
                        KIIRO
                      </span>
                      <span className="text-[9px] font-mono tracking-wide px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-semibold leading-none border border-black/5 dark:border-white/10">
                        {APP_VERSION}
                      </span>
                    </div>
                    <div className="text-[9px] text-neutral-400 font-mono tracking-widest mt-0.5">
                      DYNAMIC ISLAND
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDesktopCollapsed(true)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  title="收合至迷你圖示"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 2. 帳本切換膠囊 (文字橫排) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowWalletMenu(!showWalletMenu)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/10 hover:bg-black/[0.08] dark:hover:bg-white/15 border border-black/5 dark:border-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-acid shrink-0" />
                    <span className="truncate">{currentWallet?.name}</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-neutral-400 shrink-0 ml-1" />
                </button>

                {showWalletMenu && (
                  <div className="absolute bottom-10 left-0 w-full rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-neutral-200 dark:border-white/15 shadow-2xl p-1.5 z-50 text-xs">
                    <div className="px-2 py-1 text-[10px] text-neutral-400 font-semibold uppercase">
                      切換記帳本
                    </div>
                    {wallets.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          onSelectWallet(w.id);
                          setShowWalletMenu(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors ${
                          w.id === currentWalletId
                            ? 'bg-neutral-100 dark:bg-white/15 text-neutral-900 dark:text-white font-bold'
                            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">{w.name}</span>
                        <span className="text-[10px] text-neutral-400 font-mono">
                          {w.isShared ? '共用' : '個人'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. 垂直導覽列表 (每項內部完全文字橫排：[Icon] [標籤文字]) */}
              <div className="flex flex-col space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.key;
                  return (
                    <motion.button
                      key={item.key}
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => handleTabClick(item.key)}
                      className={`relative flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'text-neutral-900 dark:text-white font-bold'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/5'
                      }`}
                    >
                      {/* 當前激活指示背景 (滑動藥丸) */}
                      {isActive && (
                        <motion.div
                          layoutId="vertical-desktop-active-pill"
                          className="absolute inset-0 bg-neutral-900/10 dark:bg-white/15 rounded-xl border border-neutral-900/10 dark:border-white/20 shadow-xs -z-10"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        />
                      )}

                      {/* 文字橫排結構：左側圖示 + 文字標籤 */}
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive
                              ? 'text-neutral-900 dark:text-acid stroke-[2.2]'
                              : 'text-neutral-400 dark:text-neutral-500 stroke-[1.8]'
                          }`}
                        />
                        <span className="tracking-tight">{item.label}</span>
                      </div>

                      {/* 右側小圓點指示 */}
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-acid" />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* 4. 底部動作列：高彩度橫排「記一筆」大按鈕 + 日夜切換 */}
              <div className="pt-2 border-t border-black/5 dark:border-white/10 flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleTabClick('record')}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(234,255,0,0.35)] transition-all cursor-pointer ${
                    currentTab === 'record'
                      ? 'bg-acid text-black ring-2 ring-neutral-900 dark:ring-white'
                      : 'bg-acid hover:opacity-95 text-black'
                  }`}
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>記錄新支出</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={onToggleDarkMode}
                  className="p-2.5 rounded-xl bg-black/[0.04] dark:bg-white/10 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/[0.08] dark:hover:bg-white/15 transition-colors cursor-pointer"
                  title="切換色彩模式"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-acid" /> : <Moon className="w-4 h-4" />}
                </motion.button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
