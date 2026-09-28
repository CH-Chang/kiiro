import React from 'react';
import { Sun, Moon, LogOut, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface SettingsPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  darkMode,
  onToggleDarkMode,
  onLogout,
}) => {
  return (
    <div className="pb-24 pt-4 px-4 max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">偏好設定</h2>
        <p className="text-xs text-neutral-400 mt-0.5">個人化視覺與日常偏好</p>
      </div>

      {/* 外觀主題 */}
      <div className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-4">
        <div className="text-xs font-semibold text-neutral-400 tracking-wider">外觀視覺</div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-charcoal flex items-center justify-center text-neutral-600 dark:text-neutral-300">
              {darkMode ? <Moon className="w-4 h-4 text-acid" /> : <Sun className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                深色氛圍 (深炭灰)
              </div>
              <div className="text-[11px] text-neutral-400">
                {darkMode ? '已啟用深炭灰底色，柔和護眼' : '使用經典和紙米白色調'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
              darkMode ? 'bg-acid justify-end' : 'bg-neutral-300 justify-start'
            }`}
          >
            <motion.div
              layout
              className={`w-4 h-4 rounded-full ${darkMode ? 'bg-black' : 'bg-white'}`}
            />
          </button>
        </div>
      </div>

      {/* 個人帳戶與隱私 */}
      <div className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-4">
        <div className="text-xs font-semibold text-neutral-400 tracking-wider">帳戶資訊</div>

        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center font-bold text-sm">
              小明
            </div>
            <div>
              <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                ming@kiiro.app
              </div>
              <div className="text-[11px] text-neutral-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                Google 帳戶已連結
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-kinari-border dark:border-charcoal-border">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 text-red-500 text-xs font-semibold hover:bg-red-500/5 active:scale-98 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            登出此帳號
          </button>
        </div>
      </div>

      {/* 關於理念 */}
      <div className="p-6 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm text-center space-y-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-acid/20 text-neutral-900 dark:text-acid mb-1">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="font-mono text-sm font-bold tracking-widest text-neutral-800 dark:text-neutral-200">
          KIIRO
        </div>
        <p className="text-xs text-neutral-400 whitespace-pre-line leading-relaxed">
          留白生活，{'\n'}
          螢光標記。
        </p>
      </div>
    </div>
  );
};
