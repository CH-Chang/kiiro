import React from 'react';
import { motion } from 'framer-motion';

interface LandingPageProps {
  onLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen flex flex-col justify-between px-6 py-12 max-w-md mx-auto relative select-none">
      {/* 頂部極簡標記 */}
      <div className="flex items-center gap-2 pt-4">
        <div className="w-3 h-3 rounded-full bg-acid shadow-[0_0_12px_#EAFF00]" />
        <span className="font-mono font-bold tracking-widest text-lg text-neutral-800 dark:text-neutral-200">
          KIIRO
        </span>
      </div>

      {/* Slogan 主體：嚴格維持指定內容，無任何贅字 */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="my-auto py-12"
      >
        <h1 className="text-4xl md:text-5xl font-light tracking-wide leading-relaxed text-neutral-900 dark:text-neutral-50 whitespace-pre-line">
          留白生活，{'\n'}
          <span className="relative inline-block font-medium">
            <span className="relative z-10">螢光標記。</span>
            <span className="absolute bottom-1 left-0 w-full h-3 bg-acid/80 -rotate-1 rounded-sm -z-0" />
          </span>
        </h1>
      </motion.div>

      {/* 登入操作：純粹俐落 */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="pb-6"
      >
        <button
          type="button"
          onClick={onLogin}
          className="w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-2xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium text-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          使用 Google 帳號開始
        </button>
      </motion.div>
    </div>
  );
};
