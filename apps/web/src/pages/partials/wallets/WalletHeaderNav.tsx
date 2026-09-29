import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Wallet } from '../../../services/api.js';

interface WalletHeaderNavProps {
  wallets: Wallet[];
  currentIndex: number;
  currentWalletId: string;
  onPageTurn: (newIdx: number) => void;
}

export const WalletHeaderNav: React.FC<WalletHeaderNavProps> = ({
  wallets,
  currentIndex,
  currentWalletId,
  onPageTurn,
}) => {
  if (wallets.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-4 mt-6 overflow-x-auto no-scrollbar py-1">
      <div className="flex items-center gap-6">
        {wallets.map((w, idx) => {
          const active = idx === currentIndex;
          return (
            <motion.button
              key={w.id}
              onClick={() => onPageTurn(idx)}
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
          onClick={() => onPageTurn(currentIndex - 1)}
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
          onClick={() => onPageTurn(currentIndex + 1)}
          disabled={currentIndex === wallets.length - 1}
          className="p-1.5 hover:text-stone-900 dark:hover:text-white disabled:opacity-20 transition-colors"
          aria-label="後一本帳本"
        >
          <ChevronRight size={18} />
        </motion.button>
      </div>
    </div>
  );
};
