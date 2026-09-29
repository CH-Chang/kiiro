import React, { useState, useEffect } from 'react';
import { Plus, X, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import {
  api,
  Card,
  Bank,
  Channel,
  PaymentTool,
} from '../services/api.js';
import { APP_VERSION } from '../version.js';
import {
  HoldingsSkeleton,
  HoldingsEmptyState,
  HoldingCarousel,
  HoldingRulesPanel,
  HoldingModal,
} from './partials/holdings/index.js';

export const HoldingsPage: React.FC = () => {
  const navigate = useNavigate();

  const [holdings, setHoldings] = useState<Card[]>([]);
  const [catalog, setCatalog] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedHoldingIndex, setSelectedHoldingIndex] = useState<number>(0);

  // 統一持卡 Modal 狀態
  const [showHoldingModal, setShowHoldingModal] = useState(false);
  const [holdingModalMode, setHoldingModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetHolding, setTargetHolding] = useState<Card | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [holdingsData, catalogData, banksData, channelsData, toolsData] = await Promise.all([
        api.getCards(),
        api.getCardCatalog(),
        api.getBanks(),
        api.getChannels(),
        api.getPaymentTools(),
      ]);
      setHoldings(holdingsData);
      setCatalog(catalogData);
      setBanks(banksData);
      setChannels(channelsData);
      toolsData && setTools(toolsData);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '載入資料失敗' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleOpenAddHolding = () => {
    setHoldingModalMode('CREATE');
    setTargetHolding(null);
    setShowHoldingModal(true);
  };

  const handleOpenEditHolding = (holding: Card) => {
    setHoldingModalMode('EDIT');
    setTargetHolding(holding);
    setShowHoldingModal(true);
  };

  const handleDeleteHolding = async (holdingId: string) => {
    if (!window.confirm('確定要從卡夾中移除此張持卡嗎？此操作不會刪除公共卡片庫的卡片產品。')) return;
    try {
      await api.deleteCard(holdingId);
      showFeedback('success', '已從卡夾移除卡片');
      setShowHoldingModal(false);
      setTargetHolding(null);
      setSelectedHoldingIndex((prev) => Math.max(0, prev - 1));
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '移除失敗');
    }
  };

  const activeHolding = holdings[selectedHoldingIndex] || holdings[0];

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900 min-h-screen">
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

      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          章節 02 / 06
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          持卡管理 · 隨身卡夾
        </span>
      </motion.aside>

      <div className="w-full max-w-6xl xl:max-w-7xl ml-0 sm:ml-4 lg:ml-8 xl:ml-12 mr-auto px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 md:pt-12 pb-24">
        <AnimatePresence>
          {feedbackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-4 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between shadow-xs border ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
              }`}
            >
              <span>{feedbackMsg.text}</span>
              <button
                type="button"
                onClick={() => setFeedbackMsg(null)}
                className="opacity-70 hover:opacity-100 ml-3"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <header className="mb-6 sm:mb-8">
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Holdings Archive
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                我的信用卡夾
              </h1>
              <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                管理名下持卡，末四碼與到期日均以 AES-256 加密存儲，守護敏感隱私
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate({ to: '/catalog' })}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
              >
                <Layers className="w-3.5 h-3.5 stroke-[2]" />
                <span>前往卡片資料庫</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleOpenAddHolding}
                className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>新增持卡</span>
              </motion.button>
            </div>
          </div>

          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                我的卡夾
              </span>
              <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                {holdings.length} 張
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate({ to: '/catalog' })}
                className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                title="卡片資料庫"
              >
                <Layers className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleOpenAddHolding}
                className="px-2.5 py-1 rounded-full bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium flex items-center gap-1 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>新增</span>
              </button>
            </div>
          </div>
        </header>

        {isLoading ? (
          <HoldingsSkeleton />
        ) : holdings.length === 0 ? (
          <HoldingsEmptyState
            onOpenAddHolding={handleOpenAddHolding}
            onNavigateToCatalog={() => navigate({ to: '/catalog' })}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 xl:col-span-5">
              <HoldingCarousel
                holdings={holdings}
                selectedIndex={selectedHoldingIndex}
                onSelectIndex={setSelectedHoldingIndex}
                onOpenAddHolding={handleOpenAddHolding}
                onOpenEditHolding={handleOpenEditHolding}
              />
            </div>

            <div className="lg:col-span-6 xl:col-span-7">
              <HoldingRulesPanel
                holding={activeHolding}
                channels={channels}
                tools={tools}
                onNavigateToCatalogRules={(catalogCardId) => {
                  navigate({
                    to: '/catalog',
                    search: { cardId: catalogCardId },
                  });
                }}
              />
            </div>
          </div>
        )}

        <HoldingModal
          isOpen={showHoldingModal}
          mode={holdingModalMode}
          holding={targetHolding}
          banks={banks}
          catalog={catalog}
          onClose={() => {
            setShowHoldingModal(false);
            setTargetHolding(null);
          }}
          onSuccess={async (nameOrMsg) => {
            const text =
              holdingModalMode === 'CREATE'
                ? `成功將「${nameOrMsg}」收納進我的卡夾`
                : nameOrMsg;
            showFeedback('success', text);
            setShowHoldingModal(false);
            setTargetHolding(null);
            await loadData();
          }}
          onDelete={handleDeleteHolding}
          onOpenCreateCatalog={() => {
            setShowHoldingModal(false);
            navigate({ to: '/catalog' });
          }}
        />
      </div>
    </div>
  );
};
