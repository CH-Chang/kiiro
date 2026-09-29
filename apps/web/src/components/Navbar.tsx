import React from 'react';
import { Calendar, CreditCard, Plus, Layers, BookOpen, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

export type NavTab = 'calendar' | 'cards' | 'catalog' | 'record' | 'channels' | 'wallets' | 'settings';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab }) => {
  const navItems = [
    { key: 'calendar' as NavTab, label: '日曆', icon: Calendar },
    { key: 'cards' as NavTab, label: '卡夾', icon: CreditCard },
    { key: 'record' as NavTab, label: '記一筆', icon: Plus, isAction: true },
    { key: 'channels' as NavTab, label: '通路', icon: Layers },
    { key: 'wallets' as NavTab, label: '帳本', icon: BookOpen },
    { key: 'settings' as NavTab, label: '設定', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 backdrop-blur-lg bg-kinari/90 dark:bg-charcoal/90 border-t border-kinari-border dark:border-charcoal-border pb-safe">
      <div className="max-w-2xl mx-auto px-3 h-16 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.key;

          if (item.isAction) {
            return (
              <motion.button
                key={item.key}
                whileTap={{ scale: 0.92 }}
                onClick={() => onSelectTab(item.key)}
                className="relative -top-3 w-12 h-12 rounded-2xl bg-acid text-black flex items-center justify-center shadow-[0_8px_20px_rgba(234,255,0,0.35)] transition-all"
                title="快速記帳"
              >
                <Plus className="w-6 h-6 stroke-[2.5]" />
              </motion.button>
            );
          }

          return (
            <motion.button
              key={item.key}
              whileTap={{ scale: 0.92 }}
              onClick={() => onSelectTab(item.key)}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-2.5 rounded-xl transition-colors ${
                isActive
                  ? 'text-neutral-900 dark:text-neutral-100 font-medium'
                  : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-acid"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
              </div>
              <span className="text-[11px]">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
