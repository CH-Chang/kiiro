import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Store,
  ShoppingBag,
  Utensils,
  Coffee,
  Car,
  Train,
  Plane,
  Fuel,
  Film,
  Tv,
  Smartphone,
  Shirt,
  BookOpen,
  HeartPulse,
  Tag,
  Edit3,
  Trash2,
  X,
  Check,
  Search,
  CreditCard,
  Calendar,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  AlertCircle,
  Clock,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import { api, Channel, ApplicableCardInfo } from '../services/api.js';
import { APP_VERSION } from '../version.js';

// 圖示選項清單
export const AVAILABLE_ICONS = [
  { id: 'store', label: '實體超商', icon: Store },
  { id: 'shopping-bag', label: '網購百貨', icon: ShoppingBag },
  { id: 'utensils', label: '餐飲美食', icon: Utensils },
  { id: 'coffee', label: '咖啡飲品', icon: Coffee },
  { id: 'car', label: '計程乘車', icon: Car },
  { id: 'train', label: '大眾運輸', icon: Train },
  { id: 'plane', label: '機票旅遊', icon: Plane },
  { id: 'fuel', label: '加油能源', icon: Fuel },
  { id: 'film', label: '影音娛樂', icon: Film },
  { id: 'tv', label: '串流訂閱', icon: Tv },
  { id: 'smartphone', label: '3C 電信', icon: Smartphone },
  { id: 'shirt', label: '服飾配件', icon: Shirt },
  { id: 'book-open', label: '書店文教', icon: BookOpen },
  { id: 'heart-pulse', label: '藥妝保健', icon: HeartPulse },
  { id: 'tag', label: '通用標籤', icon: Tag },
];

export const getChannelIconComponent = (iconId: string) => {
  const found = AVAILABLE_ICONS.find((item) => item.id === iconId);
  return found ? found.icon : Tag;
};

// 容器階梯入場動態
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 400,
      damping: 30,
    },
  },
};

export const ChannelsPage: React.FC = () => {
  const navigate = useNavigate();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  // 反查生效卡片狀態
  const [applicableCards, setApplicableCards] = useState<ApplicableCardInfo[]>([]);
  const [isLoadingCards, setIsLoadingCards] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);

  // 搜尋過濾
  const [searchQuery, setSearchQuery] = useState('');

  // 彈窗狀態
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMobileCardsDrawer, setShowMobileCardsDrawer] = useState(false);

  // 編輯與新增暫存
  const [channelFormName, setChannelFormName] = useState('');
  const [channelFormIcon, setChannelFormIcon] = useState('tag');
  const [targetChannel, setTargetChannel] = useState<Channel | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 載入通路清單
  const fetchChannels = async () => {
    setIsLoading(true);
    try {
      const data = await api.getChannels();
      setChannels(data);
      // 若當前有選中的通路但已不存在，清空；否則若有通路且未選中，預設選中第一個
      if (data.length > 0) {
        setSelectedChannelId((prev) => {
          if (prev && data.some((c) => c.id === prev)) return prev;
          return data[0].id;
        });
      } else {
        setSelectedChannelId(null);
      }
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: '載入通路清單失敗' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChannels();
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
        if (isMounted) {
          setApplicableCards(cards);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error(err);
          setCardsError('反查適用優惠卡片時發生錯誤');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingCards(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedChannelId]);

  // 新增通路
  const handleOpenCreateModal = () => {
    setChannelFormName('');
    setChannelFormIcon('tag');
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelFormName.trim()) return;
    setIsSubmitting(true);
    try {
      const created = await api.createChannel(channelFormName.trim(), channelFormIcon);
      setChannels((prev) => [created, ...prev]);
      setSelectedChannelId(created.id);
      setShowCreateModal(false);
      setFeedbackMsg({ type: 'success', text: `已成功新增「${created.name}」` });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '新增通路失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 編輯通路
  const handleOpenEditModal = (ch: Channel, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTargetChannel(ch);
    setChannelFormName(ch.name);
    setChannelFormIcon(ch.icon || 'tag');
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetChannel || !channelFormName.trim()) return;
    setIsSubmitting(true);
    try {
      const updated = await api.updateChannel(targetChannel.id, {
        name: channelFormName.trim(),
        icon: channelFormIcon,
      });
      setChannels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setShowEditModal(false);
      setFeedbackMsg({ type: 'success', text: `已更新通路「${updated.name}」` });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '更新通路失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 刪除通路
  const handleOpenDeleteModal = (ch: Channel, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTargetChannel(ch);
    setShowDeleteModal(true);
  };

  const handleDeleteSubmit = async () => {
    if (!targetChannel) return;
    setIsSubmitting(true);
    try {
      await api.deleteChannel(targetChannel.id);
      const remaining = channels.filter((c) => c.id !== targetChannel.id);
      setChannels(remaining);
      if (selectedChannelId === targetChannel.id) {
        setSelectedChannelId(remaining.length > 0 ? remaining[0].id : null);
      }
      setShowDeleteModal(false);
      setFeedbackMsg({ type: 'success', text: `已刪除通路「${targetChannel.name}」` });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '刪除通路失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 過濾後的通路清單
  const filteredChannels = channels.filter((ch) =>
    ch.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const currentSelectedChannel = channels.find((c) => c.id === selectedChannelId);

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900 min-h-screen">
      {/* 左右兩側直書裝飾標語 (Editorial Vertical Typography) */}
      {/* 左側直書：品牌精神標語 */}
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

      {/* 右側直書：章節序號與副標（右上角，避開右下角動態島） */}
      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          章節 03 / 05
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          通路策展 · 檔期輯錄
        </span>
      </motion.aside>

      {/* 主內容區：偏左上自然鋪展，手機端 pt-16 操作優先無多餘大標題，電腦端 md:pt-12 大氣展卷 */}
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
          {/* 電腦端桌面專屬大標題（手機端隱藏） */}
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
                建立專屬消費商家標籤庫，點選即時反查生效中的信用卡回饋與雙層活動
              </p>
            </div>

            {/* 電腦端快捷新增按鈕 */}
            <div className="flex items-center gap-3">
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

          {/* 手機端精簡操作欄（操作優先：首屏展示通路統計與新增膠囊，直接進入清單） */}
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

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleOpenCreateModal}
              className="px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>新增通路</span>
            </motion.button>
          </div>
        </header>

        {/* 搜尋與快速過濾 */}
        {channels.length > 0 && (
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋通路名稱或關鍵字..."
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-white/70 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-[#E6F040] focus:border-[#E6F040] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-stone-400">
              <span className="font-mono">
                {filteredChannels.length} / {channels.length}
              </span>
              <span>個通路</span>
            </div>
          </div>
        )}

        {/* 核心內容區 (骨架屏 / 乾淨空狀態 / 雙欄展卷結構) */}
        {isLoading ? (
          /* 骨架屏載入動態 */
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
        ) : channels.length === 0 ? (
          /* 極簡日系留白空狀態 (符合無預先塞資料之純粹要求) */
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-16 sm:py-24 text-center max-w-md mx-auto px-4"
          >
            <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-stone-400">
              <Layers className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
              尚未建立任何消費通路
            </h3>
            <p className="text-xs text-stone-400 dark:text-stone-500 leading-relaxed mb-6">
              當前保持純淨未設定狀態。您可以根據日常消費習慣，自由建立超商、外送、網購或常用店家標籤，並連結信用卡回饋規則。
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>建立第一個通路</span>
            </motion.button>
          </motion.div>
        ) : (
          /* 雙欄主展卷佈局 (桌面：左 7 通路清單，右 5 反查卡片；手機：單欄可點擊抽屜) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 左側欄：通路管理列表 */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7 space-y-3"
            >
              {filteredChannels.length === 0 ? (
                <div className="py-12 text-center text-xs text-stone-400 bg-white/40 dark:bg-stone-900/30 rounded-2xl border border-stone-200 dark:border-stone-800">
                  查無符合「{searchQuery}」的通路
                </div>
              ) : (
                filteredChannels.map((ch) => {
                  const IconComp = getChannelIconComponent(ch.icon);
                  const isSelected = ch.id === selectedChannelId;

                  return (
                    <motion.div
                      key={ch.id}
                      variants={itemVariants}
                      layout
                      onClick={() => {
                        setSelectedChannelId(ch.id);
                        // 手機端點擊時自動開啟抽屜
                        if (window.innerWidth < 1024) {
                          setShowMobileCardsDrawer(true);
                        }
                      }}
                      className={`group relative p-4 sm:p-4.5 rounded-2xl cursor-pointer transition-all duration-200 border flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-white dark:bg-stone-900 border-[#E6F040] shadow-sm ring-1 ring-[#E6F040]/60'
                          : 'bg-white/70 dark:bg-stone-900/50 hover:bg-white dark:hover:bg-stone-900 border-stone-200/80 dark:border-stone-800/80 hover:border-stone-300 dark:hover:border-stone-700'
                      }`}
                    >
                      {/* 選中左側螢光標記條 */}
                      {isSelected && (
                        <motion.span
                          layoutId="selectedIndicator"
                          className="absolute left-0 top-3 bottom-3 w-1 bg-[#E6F040] rounded-r-full"
                        />
                      )}

                      {/* 通路主要資訊 */}
                      <div className="flex items-center gap-3.5 min-w-0 pl-1">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040]'
                              : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 group-hover:bg-stone-200/60 dark:group-hover:bg-stone-700/60'
                          }`}
                        >
                          <IconComp className="w-5 h-5 stroke-[1.8]" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                              {ch.name}
                            </h3>
                            {ch.isCustom && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-stone-100 dark:bg-stone-800 text-stone-400 shrink-0">
                                自訂
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-400 dark:text-stone-500 mt-0.5 flex items-center gap-1.5">
                            <span>點擊反查專屬優惠</span>
                            <span className="hidden sm:inline">·</span>
                            <span className="hidden sm:inline font-mono">
                              {AVAILABLE_ICONS.find((i) => i.id === ch.icon)?.label || '通用標籤'}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* 動作按鈕群 */}
                      <div className="flex items-center gap-1 shrink-0">
                        {/* 編輯按鈕 */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={(e) => handleOpenEditModal(ch, e)}
                          title="編輯通路與圖示"
                          className="p-2 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                        >
                          <Edit3 className="w-4 h-4 stroke-[1.8]" />
                        </motion.button>

                        {/* 刪除按鈕 */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={(e) => handleOpenDeleteModal(ch, e)}
                          title="刪除通路"
                          className="p-2 rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 stroke-[1.8]" />
                        </motion.button>

                        {/* 手機端箭頭指示 */}
                        <div className="lg:hidden text-stone-300 dark:text-stone-700 pl-1">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </motion.div>

            {/* 右側欄：桌面版反查生效優惠卡片面板 (Inverse Card Lookup Matrix) */}
            <div className="hidden lg:block lg:col-span-5 sticky top-20">
              <div className="bg-white/80 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-xs backdrop-blur-xs space-y-5">
                {/* 頂部選中通路標題 */}
                <div className="flex items-center justify-between pb-4 border-b border-stone-200/60 dark:border-stone-800/80">
                  <div className="flex items-center gap-3">
                    {currentSelectedChannel && (
                      <div className="w-9 h-9 rounded-xl bg-[#E6F040]/20 text-stone-900 dark:text-[#E6F040] flex items-center justify-center shrink-0">
                        {React.createElement(
                          getChannelIconComponent(currentSelectedChannel.icon),
                          { className: 'w-4.5 h-4.5 stroke-[2]' },
                        )}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {currentSelectedChannel?.name || '請選擇通路'}
                        </h2>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/30 text-stone-800 dark:text-[#E6F040] font-semibold">
                          反查優惠
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        即時反查目前生效之加碼信用卡與回饋率
                      </p>
                    </div>
                  </div>
                </div>

                {/* 反查卡片清單 */}
                {isLoadingCards ? (
                  <div className="py-12 text-center space-y-2">
                    <div className="w-5 h-5 mx-auto border-2 border-stone-300 border-t-[#E6F040] rounded-full animate-spin" />
                    <p className="text-xs text-stone-400">正在反查適用卡片優惠...</p>
                  </div>
                ) : cardsError ? (
                  <div className="py-8 text-center text-xs text-rose-500">
                    <AlertCircle className="w-5 h-5 mx-auto mb-1 opacity-70" />
                    <span>{cardsError}</span>
                  </div>
                ) : applicableCards.length === 0 ? (
                  /* 尚無指定加碼信用卡之提示與引導 */
                  <div className="py-10 text-center space-y-3 px-4">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-stone-100 dark:bg-stone-800/80 flex items-center justify-center text-stone-400">
                      <CreditCard className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                        此通路目前尚無指定加碼卡片
                      </h4>
                      <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">
                        目前持有的卡片未設定此通路的專屬回饋規則。若您持有的信用卡享有此通路加碼，可前往信用卡管理設定。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ to: '/cards' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-stone-700 dark:text-stone-300 text-xs font-medium transition-colors"
                    >
                      <span>前往卡片管理設定</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  /* 有生效加碼卡片：以回饋率由高至低陳列 */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-stone-400">
                      <span>共 {applicableCards.length} 檔生效優惠</span>
                      <span>依回饋率排序</span>
                    </div>

                    <div className="space-y-2.5">
                      {applicableCards.map((card, idx) => (
                        <div
                          key={card.ruleId}
                          className={`p-3.5 rounded-2xl border transition-all ${
                            idx === 0
                              ? 'bg-gradient-to-br from-[#E6F040]/10 to-transparent border-[#E6F040]/60 dark:border-[#E6F040]/40'
                              : 'bg-white/60 dark:bg-stone-800/40 border-stone-200/70 dark:border-stone-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                                  {card.paymentMethod.cardName}
                                </span>
                                {idx === 0 && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#E6F040] text-stone-900 font-bold shrink-0">
                                    首選
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 mt-0.5">
                                {card.paymentMethod.bankName}
                              </div>
                            </div>

                            {/* 總回饋率標籤 */}
                            <div className="text-right shrink-0">
                              <div className="text-base font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                                {card.rate}%
                              </div>
                              <div className="text-[10px] text-stone-400 font-mono">
                                專屬加碼
                              </div>
                            </div>
                          </div>

                          {/* 活動詳情 */}
                          <div className="mt-2.5 pt-2 border-t border-stone-200/60 dark:border-stone-800/60 space-y-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                            <div className="flex items-center justify-between">
                              <span className="truncate">{card.campaignName}</span>
                              <span className="font-mono text-stone-400 shrink-0">
                                {card.maxCashback ? `上限 $${card.maxCashback}/月` : '無回饋上限'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-stone-400">
                              <div className="flex items-center gap-1.5 font-mono">
                                <Clock className="w-3 h-3 text-stone-400" />
                                <span>
                                  {card.startDate} ~ {card.endDate}
                                </span>
                              </div>
                              {card.isActive && (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  生效中
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 手機端底部抽屜：反查生效優惠卡片 (Bottom Sheet Drawer) */}
      <AnimatePresence>
        {showMobileCardsDrawer && currentSelectedChannel && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs">
            {/* 點擊遮罩關閉 */}
            <div
              className="flex-1"
              onClick={() => setShowMobileCardsDrawer(false)}
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 rounded-t-3xl p-5 max-h-[80vh] overflow-y-auto space-y-4"
            >
              <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-2" />

              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040] flex items-center justify-center">
                    {React.createElement(
                      getChannelIconComponent(currentSelectedChannel.icon),
                      { className: 'w-4 h-4' },
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {currentSelectedChannel.name}
                    </h3>
                    <p className="text-[10px] text-stone-400">目前生效優惠卡片反查</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMobileCardsDrawer(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isLoadingCards ? (
                <div className="py-8 text-center text-xs text-stone-400">
                  反查卡片中...
                </div>
              ) : applicableCards.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs text-stone-400">此通路目前尚無指定加碼卡片</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileCardsDrawer(false);
                      navigate({ to: '/cards' });
                    }}
                    className="text-xs text-stone-900 dark:text-[#E6F040] underline font-medium"
                  >
                    前往卡片管理設定
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {applicableCards.map((card, idx) => (
                    <div
                      key={card.ruleId}
                      className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {card.paymentMethod.cardName}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {card.paymentMethod.bankName}
                          </div>
                        </div>
                        <div className="text-sm font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                          {card.rate}%
                        </div>
                      </div>
                      <div className="text-[10px] text-stone-400 flex items-center justify-between pt-1 border-t border-stone-200 dark:border-stone-700/60 font-mono">
                        <span>{card.campaignName}</span>
                        <span>{card.startDate} ~ {card.endDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 新增通路 Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    新增消費通路
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    通路名稱
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例: 全聯福利中心、Starbucks、UberEats"
                    value={channelFormName}
                    onChange={(e) => setChannelFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040] focus:border-[#E6F040]"
                  />
                </div>

                {/* 圖示選擇器 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    選擇專屬 Icon 圖示
                  </label>
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1.5 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200/70 dark:border-stone-800">
                    {AVAILABLE_ICONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = channelFormIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setChannelFormIcon(item.id)}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                            isSelected
                              ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-[#E6F040] shadow-xs border border-[#E6F040]'
                              : 'text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-white/50 dark:hover:bg-stone-800'
                          }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.8]" />
                          <span className="text-[10px] mt-1 scale-90 whitespace-nowrap">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !channelFormName.trim()}
                    className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                  >
                    {isSubmitting ? '儲存中...' : '確認新增'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 編輯通路 Modal (可改名稱與改圖示) */}
      <AnimatePresence>
        {showEditModal && targetChannel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    編輯消費通路
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    通路名稱
                  </label>
                  <input
                    type="text"
                    required
                    value={channelFormName}
                    onChange={(e) => setChannelFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040] focus:border-[#E6F040]"
                  />
                </div>

                {/* 圖示選擇器 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    更換專屬 Icon 圖示
                  </label>
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1.5 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200/70 dark:border-stone-800">
                    {AVAILABLE_ICONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = channelFormIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setChannelFormIcon(item.id)}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                            isSelected
                              ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-[#E6F040] shadow-xs border border-[#E6F040]'
                              : 'text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-white/50 dark:hover:bg-stone-800'
                          }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.8]" />
                          <span className="text-[10px] mt-1 scale-90 whitespace-nowrap">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !channelFormName.trim()}
                    className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                  >
                    {isSubmitting ? '儲存中...' : '儲存變更'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 刪除確認 Modal */}
      <AnimatePresence>
        {showDeleteModal && targetChannel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  確認刪除「{targetChannel.name}」？
                </h3>
                <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                  刪除後此通路將不再出現在快速記帳與清單中。既有的歷史消費紀錄將會妥善保留其文字快照，不受影響。
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDeleteSubmit}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                >
                  {isSubmitting ? '刪除中...' : '確認刪除'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
