import React, { useState, useEffect } from 'react';
import { Plus, Settings, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import {
  api,
  Channel,
  ChannelCategory,
  ApplicableCardInfo,
} from '../services/api.js';
import { APP_VERSION } from '../version.js';
import {
  ChannelFilterBar,
  ChannelCardGrid,
  ApplicableCardsPanel,
  MobileApplicableCardsDrawer,
  ChannelModal,
  DeleteChannelModal,
  CategoryManagerModal,
} from './partials/channels/index.js';

export * from './partials/channels/index.js';

export const ChannelsPage: React.FC = () => {
  const navigate = useNavigate();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<ChannelCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  // 類別過濾與搜尋過濾
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // 反查生效卡片狀態
  const [applicableCards, setApplicableCards] = useState<ApplicableCardInfo[]>([]);
  const [isLoadingCards, setIsLoadingCards] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);

  // 彈窗狀態
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [channelModalMode, setChannelModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetChannel, setTargetChannel] = useState<Channel | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCategoryManagerModal, setShowCategoryManagerModal] = useState(false);
  const [showMobileCardsDrawer, setShowMobileCardsDrawer] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  // 載入資料（通路與類別）
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [channelsData, categoriesData] = await Promise.all([
        api.getChannels(),
        api.getChannelCategories(),
      ]);
      setChannels(channelsData);
      setCategories(categoriesData);

      if (channelsData.length > 0) {
        setSelectedChannelId((prev) => {
          if (prev && channelsData.some((c) => c.id === prev)) return prev;
          return channelsData[0].id;
        });
      } else {
        setSelectedChannelId(null);
      }
    } catch (err: any) {
      console.error(err);
      showFeedback('error', '載入資料失敗');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 當選中通路改變時，反查其生效的信用卡加碼規則
  useEffect(() => {
    if (!selectedChannelId) {
      setApplicableCards([]);
      return;
    }

    let isMounted = true;
    setIsLoadingCards(true);
    setCardsError(null);

    api
      .getChannelApplicableCards(selectedChannelId)
      .then((cards) => {
        if (isMounted) setApplicableCards(cards);
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) {
          setCardsError('反查適用優惠卡片時發生錯誤');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingCards(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedChannelId]);

  const handleOpenCreateModal = () => {
    setChannelModalMode('CREATE');
    setTargetChannel(null);
    setShowChannelModal(true);
  };

  const handleOpenEditModal = (ch: Channel, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setChannelModalMode('EDIT');
    setTargetChannel(ch);
    setShowChannelModal(true);
  };

  const handleOpenDeleteModal = (ch: Channel, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTargetChannel(ch);
    setShowDeleteModal(true);
  };

  // 過濾後的通路清單
  const filteredChannels = channels.filter((ch) => {
    const matchQuery = ch.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const matchCategory =
      selectedCategoryFilter === 'ALL' ||
      (ch.category || 'GENERAL') === selectedCategoryFilter;
    return matchQuery && matchCategory;
  });

  const currentSelectedChannel = channels.find((c) => c.id === selectedChannelId) || null;
  const currentCategory = categories.find((c) => c.code === currentSelectedChannel?.category);

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900 min-h-screen">
      {/* 左右兩側直書裝飾標語 */}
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
          章節 04 / 06
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          通路策展 · 檔期輯錄
        </span>
      </motion.aside>

      <div className="w-full max-w-6xl xl:max-w-7xl ml-0 sm:ml-4 lg:ml-8 xl:ml-12 mr-auto px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 md:pt-12 pb-24">
        {/* 全域反饋提示 */}
        <AnimatePresence>
          {feedbackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-4 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between shadow-sm border ${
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

        {/* 頂部索引與操作列 */}
        <header className="mb-6 sm:mb-8">
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Channels & Rules Matrix
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                通路策展
              </h1>
              <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                建立專屬消費商家標籤庫，支援生活類別歸納與編修、自訂圖示，即時反查信用卡檔期優惠
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowCategoryManagerModal(true)}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
              >
                <Settings className="w-3.5 h-3.5 stroke-[2]" />
                <span>管理類別</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleOpenCreateModal}
                className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>新增通路</span>
              </motion.button>
            </div>
          </div>

          {/* 手機端精簡操作欄 */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                通路管理
              </span>
              <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                {channels.length} 個
              </span>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowCategoryManagerModal(true)}
                className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200"
                title="管理類別"
              >
                <Settings className="w-4 h-4" />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleOpenCreateModal}
                className="px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>新增通路</span>
              </motion.button>
            </div>
          </div>
        </header>

        {/* 搜尋與類別篩選膠囊 */}
        {channels.length > 0 && (
          <div className="mb-6">
            <ChannelFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategoryFilter}
              onSelectCategory={setSelectedCategoryFilter}
              categories={categories}
              channels={channels}
              filteredCount={filteredChannels.length}
              onOpenCategoryManager={() => setShowCategoryManagerModal(true)}
            />
          </div>
        )}

        {/* 核心內容區 */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-7 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-2xl bg-stone-200/50 dark:bg-stone-800/40 border border-stone-200/50 dark:border-stone-800/40"
                />
              ))}
            </div>
            <div className="lg:col-span-5 h-72 rounded-2xl bg-stone-200/40 dark:bg-stone-800/30 border border-stone-200/50 dark:border-stone-800/40" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <ChannelCardGrid
                channels={channels}
                filteredChannels={filteredChannels}
                categories={categories}
                selectedChannelId={selectedChannelId}
                onSelectChannel={(channelId) => {
                  setSelectedChannelId(channelId);
                  if (window.innerWidth < 1024) {
                    setShowMobileCardsDrawer(true);
                  }
                }}
                onOpenEditModal={handleOpenEditModal}
                onOpenDeleteModal={handleOpenDeleteModal}
                onOpenCreateModal={handleOpenCreateModal}
                onOpenCategoryManager={() => setShowCategoryManagerModal(true)}
              />
            </div>

            {/* 右側欄：桌面版反查生效優惠卡片面板 */}
            <div className="hidden lg:block lg:col-span-5 sticky top-20">
              <div className="bg-white/80 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-800 rounded-3xl p-6 shadow-xs backdrop-blur-xs">
                <ApplicableCardsPanel
                  channel={currentSelectedChannel}
                  category={currentCategory}
                  cards={applicableCards}
                  isLoading={isLoadingCards}
                  error={cardsError}
                  onNavigateToCards={() => navigate({ to: '/catalog' })}
                />
              </div>
            </div>
          </div>
        )}

        <MobileApplicableCardsDrawer
          isOpen={showMobileCardsDrawer}
          channel={currentSelectedChannel}
          cards={applicableCards}
          isLoading={isLoadingCards}
          onClose={() => setShowMobileCardsDrawer(false)}
          onNavigateToCards={() => navigate({ to: '/catalog' })}
        />

        <ChannelModal
          isOpen={showChannelModal}
          mode={channelModalMode}
          targetChannel={targetChannel}
          categories={categories}
          onClose={() => {
            setShowChannelModal(false);
            setTargetChannel(null);
          }}
          onSuccess={(msg, channel) => {
            showFeedback('success', msg);
            setShowChannelModal(false);
            setTargetChannel(null);
            if (channelModalMode === 'CREATE') {
              setChannels((prev) => [channel, ...prev]);
              setSelectedChannelId(channel.id);
            } else {
              setChannels((prev) => prev.map((c) => (c.id === channel.id ? channel : c)));
            }
          }}
          onOpenCategoryManager={() => setShowCategoryManagerModal(true)}
        />

        <DeleteChannelModal
          isOpen={showDeleteModal}
          targetChannel={targetChannel}
          onClose={() => {
            setShowDeleteModal(false);
            setTargetChannel(null);
          }}
          onSuccess={(msg, deletedId) => {
            showFeedback('success', msg);
            setShowDeleteModal(false);
            setTargetChannel(null);
            const remaining = channels.filter((c) => c.id !== deletedId);
            setChannels(remaining);
            if (selectedChannelId === deletedId) {
              setSelectedChannelId(remaining.length > 0 ? remaining[0].id : null);
            }
          }}
        />

        <CategoryManagerModal
          isOpen={showCategoryManagerModal}
          categories={categories}
          channels={channels}
          onClose={() => setShowCategoryManagerModal(false)}
          onCategoriesChange={setCategories}
          onChannelsRefresh={async () => {
            const refreshed = await api.getChannels();
            setChannels(refreshed);
          }}
          showFeedback={showFeedback}
        />
      </div>
    </div>
  );
};
