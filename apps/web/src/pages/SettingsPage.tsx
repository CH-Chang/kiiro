import React from 'react';
import { Sun, Moon, LogOut, ShieldCheck, Sparkles, Bell } from 'lucide-react';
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
    <div className="pb-28 pt-2 px-4 max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
          個人帳戶與偏好設定
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          管理您的 Google 登入資料、色彩主題與結帳日提醒偏好
        </p>
      </div>

      {/* 個人檔案卡片 (原型視覺) */}
      <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-6 space-y-4 shadow-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">帳戶資訊</div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-base shadow-xs">
              A
            </div>
            <div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white">Alex Chang</div>
              <div className="text-xs text-neutral-400 font-mono mt-0.5">alex.chang@kiiro.app</div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs text-neutral-600 dark:text-neutral-300 font-medium flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Google 帳戶已連結
          </span>
        </div>
      </div>

      {/* 介面偏好與外觀卡片 (原型視覺) */}
      <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-6 space-y-4 shadow-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-400">外觀視覺與偏好</div>

        <div className="divide-y divide-kinari-border dark:divide-charcoal-border text-xs">
          {/* 色彩模式 */}
          <div className="py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300">
                {darkMode ? <Moon className="w-4 h-4 text-acid" /> : <Sun className="w-4 h-4" />}
              </div>
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">外觀視覺風格</div>
                <div className="text-neutral-400 text-[11px] mt-0.5">
                  支援深色柔和護眼模式與清爽淺色和紙模式
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="px-3.5 py-1.5 rounded-xl border border-kinari-border dark:border-charcoal-border text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-900 dark:hover:border-acid transition cursor-pointer"
            >
              切換為{darkMode ? '淺色' : '深色'}
            </button>
          </div>

          {/* 結帳日推播提醒 */}
          <div className="py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300">
                <Bell className="w-4 h-4 text-neutral-500" />
              </div>
              <div>
                <div className="font-semibold text-neutral-900 dark:text-white">結帳日推播提醒</div>
                <div className="text-neutral-400 text-[11px] mt-0.5">
                  在信用卡結帳日前 3 天提醒對帳與確認加碼檔期
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="w-4 h-4 rounded text-neutral-900 focus:ring-acid cursor-pointer accent-black dark:accent-acid"
            />
          </div>

          {/* 貨幣符號 */}
          <div className="py-3.5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-neutral-900 dark:text-white">貨幣單位</div>
              <div className="text-neutral-400 text-[11px] mt-0.5">預設以新台幣記帳精算</div>
            </div>
            <span className="font-mono text-neutral-500 font-medium">TWD (NT$)</span>
          </div>
        </div>
      </div>

      {/* 關於品牌與精神 */}
      <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-6 shadow-xs text-center space-y-2">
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

      {/* 登出按鈕 */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-red-500/30 text-red-500 text-xs font-semibold hover:bg-red-500/5 active:scale-98 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          登出此帳號
        </button>
      </div>
    </div>
  );
};

