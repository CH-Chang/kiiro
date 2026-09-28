import React, { useState } from 'react';
import { Sun, Moon, BookOpen, ChevronDown, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { NavTab } from './Navbar.js';

export interface WalletOption {
  id: string;
  name: string;
  isShared: boolean;
}

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  wallets: WalletOption[];
  currentWalletId: string;
  onSelectWallet: (id: string) => void;
  currentTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  wallets,
  currentWalletId,
  onSelectWallet,
  currentTab = 'calendar',
  onSelectTab,
}) => {
  const currentWallet = wallets.find((w) => w.id === currentWalletId) || wallets[0];
  const [showWalletMenu, setShowWalletMenu] = useState(false);

  const desktopNavItems: { key: NavTab; label: string; isAction?: boolean }[] = [
    { key: 'calendar', label: '日曆記帳' },
    { key: 'cards', label: '信用卡夾' },
    { key: 'channels', label: '通路與活動' },
    { key: 'wallets', label: '帳本管理' },
    { key: 'record', label: '記一筆', isAction: true },
    { key: 'settings', label: '個人設定' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/90 dark:bg-charcoal/90 border-b border-kinari-border dark:border-charcoal-border transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        
        {/* 左側品牌 Logo */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-acid flex items-center justify-center font-black text-xs text-black shadow-[0_0_10px_#EAFF00]">
            K
          </div>
          <div className="flex items-baseline">
            <span className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
              KIIRO
            </span>
            <span className="text-[11px] text-neutral-400 hidden sm:inline ml-2 font-medium">
              留白生活，螢光標記
            </span>
          </div>
        </div>

        {/* 中間：帳本切換器 */}
        {wallets.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowWalletMenu(!showWalletMenu)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border hover:border-neutral-900 dark:hover:border-neutral-200 transition text-xs font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-acid shadow-[0_0_6px_#EAFF00]" />
              <span className="truncate max-w-[130px] sm:max-w-[180px]">{currentWallet?.name || '生活帳本'}</span>
              <span className="text-[10px] text-neutral-400 font-mono">
                {currentWallet?.isShared ? '[共用]' : '[私有]'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            </button>

            {showWalletMenu && (
              <div className="absolute top-10 left-1/2 -translate-x-1/2 w-60 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal shadow-xl p-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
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
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-colors ${
                      w.id === currentWalletId
                        ? 'font-bold text-neutral-900 dark:text-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <span className="truncate">{w.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/50 dark:bg-neutral-700/50 text-neutral-500 font-mono">
                      {w.isShared ? '共用' : '個人'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 右側：電腦與平板主導航列 (hidden md:flex，使用 <a> 標籤還原原型規格) */}
        <div className="hidden md:flex items-center gap-1.5 text-xs font-medium">
          {desktopNavItems.map((item) => {
            const isActive = currentTab === item.key;
            if (item.isAction) {
              return (
                <a
                  key={item.key}
                  href={`#${item.key}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectTab?.(item.key);
                  }}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1 font-bold transition shadow-sm ${
                    isActive
                      ? 'bg-acid text-black ring-2 ring-black dark:ring-white'
                      : 'bg-acid hover:bg-acid-hover text-black'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{item.label}</span>
                </a>
              );
            }

            return (
              <a
                key={item.key}
                href={`#${item.key}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectTab?.(item.key);
                }}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
                    : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          {/* 日夜模式切換按鈕 */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={onToggleDarkMode}
            className="p-2 ml-1 rounded-xl text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            title="切換日夜模式"
          >
            {darkMode ? <Sun className="w-4 h-4 text-acid" /> : <Moon className="w-4 h-4" />}
          </motion.button>
        </div>

        {/* 手機端的主題切換按鈕 (md:hidden) */}
        <div className="md:hidden flex items-center">
          <motion.button
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={onToggleDarkMode}
            className="p-2 rounded-xl text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors"
            title="切換日夜模式"
          >
            {darkMode ? <Sun className="w-4 h-4 text-acid" /> : <Moon className="w-4 h-4" />}
          </motion.button>
        </div>

      </div>
    </header>
  );
};
