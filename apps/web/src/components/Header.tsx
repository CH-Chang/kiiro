import React from 'react';
import { Sun, Moon, BookOpen, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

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
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  wallets,
  currentWalletId,
  onSelectWallet,
}) => {
  const currentWallet = wallets.find((w) => w.id === currentWalletId) || wallets[0];
  const [showWalletMenu, setShowWalletMenu] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-kinari/80 dark:bg-charcoal/80 border-b border-kinari-border dark:border-charcoal-border transition-colors">
      <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-acid shadow-[0_0_10px_#EAFF00]" />
          <span className="font-mono font-bold tracking-widest text-lg">KIIRO</span>
        </div>

        {/* 帳本切換 */}
        {wallets.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowWalletMenu(!showWalletMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-neutral-200/60 dark:bg-neutral-800/80 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-neutral-500" />
              <span className="truncate max-w-[120px]">{currentWallet?.name || '生活帳本'}</span>
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>

            {showWalletMenu && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card shadow-lg py-1 z-50">
                <div className="px-3 py-1.5 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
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
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors ${
                      w.id === currentWalletId ? 'font-bold text-neutral-900 dark:text-neutral-100' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span>{w.name}</span>
                    {w.isShared && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500">
                        共用
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 主題切換 */}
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
    </header>
  );
};
