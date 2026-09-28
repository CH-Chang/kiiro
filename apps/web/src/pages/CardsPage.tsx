import React, { useState, useEffect } from 'react';
import {
  Plus,
  CreditCard,
  Calendar,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Clock,
  Layers,
  ShieldCheck,
  Lock,
  Edit3,
  Trash2,
  ArrowLeft,
  Check,
  AlertCircle,
  Percent,
  Coins,
  Building2,
  Palette,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  api,
  Card,
  Bank,
  CashbackRule,
  Channel,
  PaymentTool,
} from '../services/api.js';
import { APP_VERSION } from '../version.js';

// 卡面預設漸層色彩主題
export const CARD_GRADIENTS = [
  { id: 'emerald', label: '松綠墨韻', class: 'from-emerald-900 via-teal-950 to-stone-900' },
  { id: 'rose', label: '緋紅雅緻', class: 'from-rose-900 via-stone-900 to-zinc-950' },
  { id: 'indigo', label: '靛藍星夜', class: 'from-indigo-950 via-slate-900 to-stone-950' },
  { id: 'amber', label: '琥珀琉金', class: 'from-amber-900 via-stone-900 to-zinc-950' },
  { id: 'charcoal', label: '曜黑極簡', class: 'from-zinc-900 via-stone-900 to-black' },
  { id: 'acid', label: '螢光躍動', class: 'from-stone-900 via-neutral-900 to-stone-800 border-l-4 border-l-[#E6F040]' },
];

export const CardsPage: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 多階層導覽：'LIST' (卡夾總覽) | 'DETAIL' (卡片詳情與活動策展)
  const [viewMode, setViewMode] = useState<'LIST' | 'DETAIL'>('LIST');
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  // 篩選與搜尋
  const [selectedBankFilter, setSelectedBankFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // 彈窗狀態
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [showEditCardModal, setShowEditCardModal] = useState(false);
  const [showDeleteCardConfirm, setShowDeleteCardConfirm] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleModalMode, setRuleModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetRuleId, setTargetRuleId] = useState<string | null>(null);

  // 新增卡片表單 state
  const [cardFormBankName, setCardFormBankName] = useState('');
  const [cardFormBankId, setCardFormBankId] = useState('');
  const [cardFormName, setCardFormName] = useState('');
  const [cardFormCycleDay, setCardFormCycleDay] = useState(10);
  const [cardFormBaseRate, setCardFormBaseRate] = useState(0.5);
  const [cardFormLast4, setCardFormLast4] = useState('');
  const [cardFormExpiry, setCardFormExpiry] = useState('');
  const [cardFormColor, setCardFormColor] = useState(CARD_GRADIENTS[0].class);
  const [cardFormNote, setCardFormNote] = useState('');

  // 活動規則表單 state
  const [ruleName, setRuleName] = useState('');
  const [ruleRate, setRuleRate] = useState(3.0);
  const [ruleHasCap, setRuleHasCap] = useState(true);
  const [ruleCap, setRuleCap] = useState(500);
  const [ruleChannelId, setRuleChannelId] = useState('');
  const [ruleToolId, setRuleToolId] = useState('');
  const [ruleStartDate, setRuleStartDate] = useState('2026-01-01');
  const [ruleEndDate, setRuleEndDate] = useState('2026-12-31');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 載入資料
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cardsData, banksData, channelsData, toolsData] = await Promise.all([
        api.getCards(),
        api.getBanks(),
        api.getChannels(),
        api.getPaymentTools(),
      ]);
      setCards(cardsData);
      setBanks(banksData);
      setChannels(channelsData);
      setTools(toolsData);
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({ type: 'error', text: '載入卡片資料失敗' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 當前詳情檢視的卡片物件
  const activeCard = cards.find((c) => c.id === activeCardId) || null;

  // 進入卡片詳情
  const handleOpenCardDetail = (cardId: string) => {
    setActiveCardId(cardId);
    setViewMode('DETAIL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 返回卡片總覽列表
  const handleBackToList = () => {
    setViewMode('LIST');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 開啟新增卡片 Modal
  const handleOpenAddCardModal = () => {
    const firstBank = banks[0];
    setCardFormBankName(firstBank ? firstBank.shortName : '國泰世華');
    setCardFormBankId(firstBank ? firstBank.id : '');
    setCardFormName('');
    setCardFormCycleDay(10);
    setCardFormBaseRate(0.5);
    setCardFormLast4('');
    setCardFormExpiry('');
    setCardFormColor(CARD_GRADIENTS[0].class);
    setCardFormNote('');
    setShowAddCardModal(true);
  };

  // 提交新增卡片
  const handleAddCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardFormBankName.trim() || !cardFormName.trim()) return;
    setIsSubmitting(true);
    try {
      const created = await api.createCard('default-user', {
        bankId: cardFormBankId || undefined,
        bankName: cardFormBankName.trim(),
        cardName: cardFormName.trim(),
        billingCycleDay: Number(cardFormCycleDay),
        baseCashbackRate: Number(cardFormBaseRate),
        cardColor: cardFormColor,
        cardLastFour: cardFormLast4.trim(),
        expiryDate: cardFormExpiry.trim(),
        note: cardFormNote.trim(),
      });
      setCards((prev) => [...prev, created]);
      setShowAddCardModal(false);
      setFeedbackMsg({ type: 'success', text: `已成功新增「${created.cardName}」` });
      setTimeout(() => setFeedbackMsg(null), 3000);
      // 自動進入新卡片的詳情頁，方便進一步設定活動
      handleOpenCardDetail(created.id);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '新增信用卡失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 開啟編輯卡片 Modal
  const handleOpenEditCardModal = () => {
    if (!activeCard) return;
    setCardFormBankName(activeCard.bankName);
    setCardFormBankId(activeCard.bankId || '');
    setCardFormName(activeCard.cardName);
    setCardFormCycleDay(activeCard.billingCycleDay);
    setCardFormBaseRate(activeCard.baseCashbackRate);
    setCardFormLast4(activeCard.cardLastFour || activeCard.last4Digits || '');
    setCardFormExpiry(activeCard.expiryDate || '');
    setCardFormColor(activeCard.cardColor || CARD_GRADIENTS[0].class);
    setCardFormNote(activeCard.note || '');
    setShowEditCardModal(true);
  };

  // 提交更新卡片
  const handleEditCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard || !cardFormName.trim()) return;
    setIsSubmitting(true);
    try {
      const updated = await api.updateCard(activeCard.id, {
        bankId: cardFormBankId || undefined,
        bankName: cardFormBankName.trim(),
        cardName: cardFormName.trim(),
        billingCycleDay: Number(cardFormCycleDay),
        baseCashbackRate: Number(cardFormBaseRate),
        cardColor: cardFormColor,
        cardLastFour: cardFormLast4.trim(),
        expiryDate: cardFormExpiry.trim(),
        note: cardFormNote.trim(),
      });
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setShowEditCardModal(false);
      setFeedbackMsg({ type: 'success', text: `已更新「${updated.cardName}」卡片資訊` });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '更新信用卡失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 刪除卡片
  const handleDeleteCardSubmit = async () => {
    if (!activeCard) return;
    setIsSubmitting(true);
    try {
      await api.deleteCard(activeCard.id);
      const remaining = cards.filter((c) => c.id !== activeCard.id);
      setCards(remaining);
      setShowDeleteCardConfirm(false);
      setFeedbackMsg({ type: 'success', text: `已刪除「${activeCard.cardName}」` });
      setTimeout(() => setFeedbackMsg(null), 3000);
      handleBackToList();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '刪除信用卡失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===== 加碼活動規則操作 (Rule Curator) =====
  const handleOpenAddRuleModal = () => {
    setRuleModalMode('CREATE');
    setTargetRuleId(null);
    setRuleName('');
    setRuleRate(3.0);
    setRuleHasCap(true);
    setRuleCap(500);
    setRuleChannelId('');
    setRuleToolId('');
    setRuleStartDate('2026-01-01');
    setRuleEndDate('2026-12-31');
    setShowRuleModal(true);
  };

  const handleOpenEditRuleModal = (rule: CashbackRule) => {
    setRuleModalMode('EDIT');
    setTargetRuleId(rule.id);
    setRuleName(rule.campaignName || rule.name || '');
    setRuleRate(rule.rate ?? rule.bonusRate ?? 3.0);
    const cap = rule.maxCashback ?? rule.monthlyCap;
    setRuleHasCap(cap !== undefined && cap !== null);
    setRuleCap(cap || 500);
    setRuleChannelId(rule.channelId || '');
    setRuleToolId(rule.paymentToolId || '');
    setRuleStartDate(rule.startDate || '2026-01-01');
    setRuleEndDate(rule.endDate || '2026-12-31');
    setShowRuleModal(true);
  };

  const handleRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard || !ruleName.trim()) return;
    setIsSubmitting(true);
    try {
      const payload: Partial<CashbackRule> = {
        campaignName: ruleName.trim(),
        rate: Number(ruleRate),
        maxCashback: ruleHasCap ? Number(ruleCap) : undefined,
        channelId: ruleChannelId || undefined,
        paymentToolId: ruleToolId || undefined,
        startDate: ruleStartDate,
        endDate: ruleEndDate,
      };

      if (ruleModalMode === 'CREATE') {
        const createdRule = await api.addCardRule(activeCard.id, payload);
        const updatedCard = {
          ...activeCard,
          rules: [...(activeCard.rules || []), createdRule],
        };
        setCards((prev) =>
          prev.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
        );
        setFeedbackMsg({ type: 'success', text: `已新增加碼活動「${createdRule.campaignName}」` });
      } else if (ruleModalMode === 'EDIT' && targetRuleId) {
        const updatedRule = await api.updateCardRule(targetRuleId, payload);
        const updatedCard = {
          ...activeCard,
          rules: (activeCard.rules || []).map((r) =>
            r.id === updatedRule.id ? updatedRule : r,
          ),
        };
        setCards((prev) =>
          prev.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
        );
        setFeedbackMsg({ type: 'success', text: `已更新加碼活動「${updatedRule.campaignName}」` });
      }
      setShowRuleModal(false);
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '儲存加碼活動失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!activeCard) return;
    if (!window.confirm('確定要刪除此項加碼活動規則嗎？')) return;
    setIsSubmitting(true);
    try {
      await api.deleteCardRule(ruleId);
      const updatedCard = {
        ...activeCard,
        rules: (activeCard.rules || []).filter((r) => r.id !== ruleId),
      };
      setCards((prev) =>
        prev.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
      );
      setFeedbackMsg({ type: 'success', text: '已刪除該項加碼活動規則' });
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || '刪除加碼活動失敗' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 銀行快篩過濾
  const uniqueBanks = Array.from(new Set(cards.map((c) => c.bankName)));
  const filteredCards = cards.filter((c) => {
    const matchBank =
      selectedBankFilter === 'ALL' || c.bankName === selectedBankFilter;
    const matchQuery =
      c.cardName.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      c.bankName.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (c.cardLastFour && c.cardLastFour.includes(searchQuery.trim()));
    return matchBank && matchQuery;
  });

  return (
    <div className="relative w-full text-stone-800 dark:text-stone-100 selection:bg-[#E6F040] selection:text-stone-900 min-h-screen">
      {/* 左右兩側直書裝飾標語 (Editorial Vertical Typography) */}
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

      {/* 右側直書：章節 02 / 05 */}
      <motion.aside
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="hidden 2xl:flex fixed right-8 top-14 z-20 pointer-events-none select-none flex-col items-center gap-5"
        aria-hidden="true"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shadow-[0_0_8px_rgba(230,240,64,0.8)]" />
        <span className="text-xs tracking-[0.35em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          章節 02 / 05
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          卡夾策展 · 權益輯錄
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

        {/* ===== 階層一：信用卡夾總覽檢視 (Cards Overview List) ===== */}
        {viewMode === 'LIST' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* 頂部索引與操作列 */}
            <header className="mb-6 sm:mb-8">
              {/* 電腦端桌面專屬大標題 */}
              <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                    <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                      Cardholder Portfolio
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                      {APP_VERSION}
                    </span>
                  </div>
                  <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                    信用卡夾
                  </h1>
                  <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                    雙層卡片架構 · 機敏資料採用高強度 AES-256 加密儲存 · 點選卡片設定專屬檔期加碼
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleOpenAddCardModal}
                    className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>新增信用卡</span>
                  </motion.button>
                </div>
              </div>

              {/* 手機端精簡操作欄 */}
              <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    信用卡夾
                  </span>
                  <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                    {cards.length} 張卡
                  </span>
                </div>

                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleOpenAddCardModal}
                  className="px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>新增卡片</span>
                </motion.button>
              </div>
            </header>

            {/* 搜尋與銀行篩選膠囊 */}
            {cards.length > 0 && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜尋卡名、發卡銀行或卡片末碼..."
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
                      {filteredCards.length} / {cards.length}
                    </span>
                    <span>張卡片</span>
                  </div>
                </div>

                {/* 銀行篩選膠囊 */}
                {uniqueBanks.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedBankFilter('ALL')}
                      className={`px-3 py-1.5 rounded-full transition-all whitespace-nowrap text-xs font-medium ${
                        selectedBankFilter === 'ALL'
                          ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 shadow-2xs font-semibold'
                          : 'bg-stone-100/80 hover:bg-stone-200/80 dark:bg-stone-800/60 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      全部銀行 ({cards.length})
                    </button>

                    {uniqueBanks.map((bName) => {
                      const count = cards.filter((c) => c.bankName === bName).length;
                      const isSelected = selectedBankFilter === bName;

                      return (
                        <button
                          key={bName}
                          type="button"
                          onClick={() => setSelectedBankFilter(bName)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all whitespace-nowrap text-xs ${
                            isSelected
                              ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 shadow-2xs font-semibold'
                              : 'bg-stone-100/80 hover:bg-stone-200/80 dark:bg-stone-800/60 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          <span>{bName}</span>
                          <span className="text-[10px] opacity-75 font-mono">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 核心卡片列表 */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-52 rounded-3xl bg-stone-200/50 dark:bg-stone-800/40 border border-stone-200/50 dark:border-stone-800/40"
                  />
                ))}
              </div>
            ) : cards.length === 0 ? (
              /* 空狀態 */
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-16 sm:py-24 text-center max-w-md mx-auto px-4"
              >
                <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-center text-stone-400">
                  <CreditCard className="w-7 h-7 stroke-[1.5]" />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
                  尚未綁定任何信用卡
                </h3>
                <p className="text-xs text-stone-400 dark:text-stone-500 leading-relaxed mb-6">
                  新增您持有的信用卡，設定結帳日、基本回饋率與各通路專屬加碼檔期。末四碼等機敏資訊皆採用高強度 AES-256 加密存儲。
                </p>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleOpenAddCardModal}
                  className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>新增第一張信用卡</span>
                </motion.button>
              </motion.div>
            ) : (
              /* 卡片網格陳列 */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredCards.map((card) => {
                  const rulesCount = card.rules?.length || 0;

                  return (
                    <motion.div
                      key={card.id}
                      whileHover={{ y: -3, transition: { duration: 0.2 } }}
                      onClick={() => handleOpenCardDetail(card.id)}
                      className={`group relative rounded-3xl p-5.5 text-white overflow-hidden shadow-xs cursor-pointer border border-white/10 bg-gradient-to-br ${
                        card.cardColor || 'from-stone-900 to-stone-700'
                      }`}
                    >
                      {/* 背景微光飾紋 */}
                      <div className="absolute -right-12 -top-12 w-40 h-40 bg-white/5 rounded-full blur-2xl pointer-events-none" />

                      <div className="relative z-10 flex flex-col justify-between h-44">
                        {/* 卡片頂部 */}
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] tracking-wider uppercase opacity-75 font-medium">
                              {card.bankName}
                            </div>
                            <h3 className="text-lg font-bold tracking-tight text-white mt-0.5 truncate">
                              {card.cardName}
                            </h3>
                          </div>

                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[10px] font-mono text-white/90">
                            <Lock className="w-3 h-3 text-[#E6F040]" />
                            <span>{card.maskedLastFour || '•••• 8888'}</span>
                          </div>
                        </div>

                        {/* 卡片底部指標與操作引導 */}
                        <div>
                          <div className="grid grid-cols-3 gap-2 py-2 border-t border-white/10 text-xs">
                            <div>
                              <div className="text-[10px] text-white/60">基本回饋</div>
                              <div className="font-mono font-bold text-white text-sm">
                                {card.baseCashbackRate}%
                              </div>
                            </div>

                            <div>
                              <div className="text-[10px] text-white/60">結帳日</div>
                              <div className="font-mono font-bold text-white text-sm">
                                每月 {card.billingCycleDay} 日
                              </div>
                            </div>

                            <div>
                              <div className="text-[10px] text-white/60">專屬活動</div>
                              <div className="font-mono font-bold text-[#E6F040] text-sm">
                                {rulesCount} 檔
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 flex items-center justify-between text-[11px] text-white/70 group-hover:text-white transition-colors">
                            <span>點擊管理權益與詳情</span>
                            <div className="flex items-center gap-1">
                              <span className="font-medium">進入設定</span>
                              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== 階層二：卡片詳情與活動策展 (Card Detail & Rules View) ===== */}
        {viewMode === 'DETAIL' && activeCard && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* 詳情頂部麵包屑與動作 */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200/60 dark:border-stone-800/80">
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-[#E6F040] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>返回信用卡夾</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenEditCardModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>編輯卡片屬性</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeleteCardConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>刪除卡片</span>
                </button>
              </div>
            </div>

            {/* 兩大核心分區佈局：左側卡片規格與加密資訊，右側專屬活動策展 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* 第一層：卡片屬性與持卡實例面板 (Card Attributes & User Instance) */}
              <div className="lg:col-span-5 space-y-5">
                {/* 實體卡面模擬卡 */}
                <div
                  className={`rounded-3xl p-6 text-white shadow-md relative overflow-hidden bg-gradient-to-br ${
                    activeCard.cardColor || 'from-stone-900 to-stone-700'
                  }`}
                >
                  <div className="relative z-10 space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-widest text-white/80">
                        {activeCard.bankName}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] text-white/70 font-mono">
                        <Lock className="w-3 h-3 text-[#E6F040]" />
                        <span>AES-256 VAULT</span>
                      </div>
                    </div>

                    <div>
                      <h2 className="text-xl font-bold tracking-tight">{activeCard.cardName}</h2>
                      {activeCard.note && (
                        <p className="text-xs text-white/70 mt-0.5">{activeCard.note}</p>
                      )}
                    </div>

                    <div className="flex items-end justify-between font-mono pt-4">
                      <div>
                        <div className="text-[9px] uppercase tracking-wider text-white/60">
                          CARD NUMBER
                        </div>
                        <div className="text-sm font-semibold tracking-wider">
                          {activeCard.maskedLastFour || '•••• ••••'}
                        </div>
                      </div>

                      {activeCard.expiryDate && (
                        <div>
                          <div className="text-[9px] uppercase tracking-wider text-white/60">
                            EXPIRES
                          </div>
                          <div className="text-sm font-semibold tracking-wider">
                            {activeCard.expiryDate}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 卡片屬性與個人資訊明細清單 */}
                <div className="bg-white/80 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
                    <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-stone-500" />
                      <span>卡片規格與設定</span>
                    </h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono">
                      加密保護中
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">發卡銀行</span>
                      <span className="font-medium text-stone-800 dark:text-stone-200">
                        {activeCard.bankName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">卡片全名</span>
                      <span className="font-medium text-stone-800 dark:text-stone-200">
                        {activeCard.cardName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">帳單結帳日</span>
                      <span className="font-mono font-medium text-stone-800 dark:text-stone-200">
                        每月 {activeCard.billingCycleDay} 日
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">基礎一般回饋率</span>
                      <span className="font-mono font-bold text-stone-900 dark:text-[#E6F040]">
                        {activeCard.baseCashbackRate}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">卡片末四碼 (可選填)</span>
                      <span className="font-mono text-stone-700 dark:text-stone-300">
                        {activeCard.cardLastFour ? activeCard.cardLastFour : '未填寫'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">卡片有效到期日 (可選填)</span>
                      <span className="font-mono text-stone-700 dark:text-stone-300">
                        {activeCard.expiryDate ? activeCard.expiryDate : '未填寫'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleOpenEditCardModal}
                      className="w-full py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-750 text-stone-700 dark:text-stone-300 text-xs font-semibold transition-colors"
                    >
                      修改個人卡片設定
                    </button>
                  </div>
                </div>
              </div>

              {/* 第二層：專屬加碼活動規則策展 (Campaigns & Cashback Rules Curator) */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      專屬檔期加碼活動
                    </h3>
                    <p className="text-xs text-stone-400">
                      設定限時活動、指定通路、指定行動支付與回饋上限，記帳時自動精準比對
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenAddRuleModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>新增加碼活動</span>
                  </button>
                </div>

                {/* 活動列表 */}
                {(!activeCard.rules || activeCard.rules.length === 0) ? (
                  <div className="py-12 text-center rounded-3xl bg-white/60 dark:bg-stone-900/40 border border-stone-200 dark:border-stone-800 space-y-2">
                    <Sparkles className="w-6 h-6 mx-auto text-stone-400" />
                    <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                      此卡片目前尚無加碼活動
                    </h4>
                    <p className="text-[11px] text-stone-400 max-w-sm mx-auto">
                      消費時將一律依基礎回饋率 {activeCard.baseCashbackRate}% 計算。立即建立新活動，例如「行動支付 3.3%」或「星巴克 5% 加碼」。
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleOpenAddRuleModal}
                        className="px-3.5 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-medium"
                      >
                        + 建立第一個加碼活動
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeCard.rules.map((rule, idx) => {
                      const ruleRateVal = rule.rate ?? rule.bonusRate ?? 0;
                      const capVal = rule.maxCashback ?? rule.monthlyCap;

                      return (
                        <div
                          key={rule.id}
                          className="p-4.5 rounded-2xl bg-white/80 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 shadow-2xs space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                                  {rule.campaignName || rule.name}
                                </h4>
                                {idx === 0 && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#E6F040] text-stone-900 font-bold">
                                    主打加碼
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-400 mt-1">
                                {rule.channel && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                                    指定通路：{rule.channel.name}
                                  </span>
                                )}
                                {rule.paymentTool && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                                    指定工具：{rule.paymentTool.name}
                                  </span>
                                )}
                                {!rule.channel && !rule.paymentTool && (
                                  <span className="text-stone-400">不限通路全消費適用</span>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-lg font-bold font-mono text-stone-900 dark:text-[#E6F040]">
                                +{ruleRateVal}%
                              </div>
                              <div className="text-[10px] text-stone-400 font-mono">
                                {capVal ? `月上限 $${capVal}` : '無上限'}
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs text-stone-400">
                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {rule.startDate || '2026-01-01'} ~ {rule.endDate || '2026-12-31'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditRuleModal(rule)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                                title="編輯活動"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRule(rule.id)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                title="刪除活動"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* ===== 新增信用卡 Modal ===== */}
      <AnimatePresence>
        {showAddCardModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    新增信用卡
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCardModal(false)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddCardSubmit} className="space-y-4">
                {/* 發卡銀行選取 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    選擇發卡商業銀行
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-1 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200 dark:border-stone-800">
                    {banks.map((b) => {
                      const isSelected = cardFormBankName === b.shortName;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setCardFormBankName(b.shortName);
                            setCardFormBankId(b.id);
                          }}
                          className={`p-2 rounded-xl text-xs text-left transition-all border ${
                            isSelected
                              ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 border-stone-900 dark:border-[#E6F040] font-semibold'
                              : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400 border-stone-200/70 dark:border-stone-700/60'
                          }`}
                        >
                          <div className="text-[10px] font-mono text-stone-400">{b.code}</div>
                          <div className="truncate font-medium">{b.shortName}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 卡片名稱 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    信用卡產品名稱
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例: CUBE卡、黑狗卡 (@GoGo)、玫瑰Giving卡"
                    value={cardFormName}
                    onChange={(e) => setCardFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      基礎一般回饋率 (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={cardFormBaseRate}
                      onChange={(e) => setCardFormBaseRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      帳單結帳日 (每月幾號)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      required
                      value={cardFormCycleDay}
                      onChange={(e) => setCardFormCycleDay(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>
                </div>

                {/* 個人持卡敏感資料 (選填，加密存儲) */}
                <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                      <span>持卡個資 (選填 · AES-256 加密存儲)</span>
                    </span>
                    <span className="text-[10px] text-stone-400">非必填</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">
                        卡片末四碼 (例: 3410)
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="3410"
                        value={cardFormLast4}
                        onChange={(e) => setCardFormLast4(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">
                        有效月年 (例: 08/28)
                      </label>
                      <input
                        type="text"
                        maxLength={5}
                        placeholder="MM/YY"
                        value={cardFormExpiry}
                        onChange={(e) => setCardFormExpiry(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                      />
                    </div>
                  </div>
                </div>

                {/* 卡面色彩主題選取 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    卡面漸層主題
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {CARD_GRADIENTS.map((g) => {
                      const isSelected = cardFormColor === g.class;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setCardFormColor(g.class)}
                          className={`h-11 rounded-xl bg-gradient-to-br ${g.class} p-2 flex items-center justify-between text-white text-[11px] font-medium border ${
                            isSelected ? 'ring-2 ring-[#E6F040] border-transparent' : 'border-white/10'
                          }`}
                        >
                          <span className="truncate">{g.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#E6F040]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddCardModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !cardFormName.trim()}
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

      {/* ===== 編輯信用卡 Modal ===== */}
      <AnimatePresence>
        {showEditCardModal && activeCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    編輯信用卡屬性與個資
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditCardModal(false)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditCardSubmit} className="space-y-4">
                {/* 發卡銀行 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    發卡商業銀行
                  </label>
                  <select
                    value={cardFormBankName}
                    onChange={(e) => {
                      setCardFormBankName(e.target.value);
                      const found = banks.find((b) => b.shortName === e.target.value);
                      if (found) setCardFormBankId(found.id);
                    }}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                  >
                    {banks.map((b) => (
                      <option key={b.id} value={b.shortName}>
                        {b.code} - {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 卡片名稱 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    信用卡產品名稱
                  </label>
                  <input
                    type="text"
                    required
                    value={cardFormName}
                    onChange={(e) => setCardFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      基礎一般回饋率 (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={cardFormBaseRate}
                      onChange={(e) => setCardFormBaseRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      帳單結帳日 (每月幾號)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      required
                      value={cardFormCycleDay}
                      onChange={(e) => setCardFormCycleDay(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>
                </div>

                {/* 個人持卡敏感資料 (加密存儲) */}
                <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                      <span>持卡個資 (選填 · AES-256 加密存儲)</span>
                    </span>
                    <span className="text-[10px] text-stone-400">非必填</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">
                        卡片末四碼
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="3410"
                        value={cardFormLast4}
                        onChange={(e) => setCardFormLast4(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">
                        有效月年 (MM/YY)
                      </label>
                      <input
                        type="text"
                        maxLength={5}
                        placeholder="08/28"
                        value={cardFormExpiry}
                        onChange={(e) => setCardFormExpiry(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                      />
                    </div>
                  </div>
                </div>

                {/* 卡面主題 */}
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    卡面漸層主題
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {CARD_GRADIENTS.map((g) => {
                      const isSelected = cardFormColor === g.class;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setCardFormColor(g.class)}
                          className={`h-11 rounded-xl bg-gradient-to-br ${g.class} p-2 flex items-center justify-between text-white text-[11px] font-medium border ${
                            isSelected ? 'ring-2 ring-[#E6F040] border-transparent' : 'border-white/10'
                          }`}
                        >
                          <span className="truncate">{g.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#E6F040]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowEditCardModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !cardFormName.trim()}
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

      {/* ===== 刪除卡片確認 Modal ===== */}
      <AnimatePresence>
        {showDeleteCardConfirm && activeCard && (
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
                  確認刪除「{activeCard.cardName}」？
                </h3>
                <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                  刪除後此卡片及其所設定的所有加碼檔期活動將一併移除。
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteCardConfirm(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDeleteCardSubmit}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                >
                  {isSubmitting ? '刪除中...' : '確認刪除'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== 新增 / 編輯加碼活動 Modal (Rule Modal) ===== */}
      <AnimatePresence>
        {showRuleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    {ruleModalMode === 'CREATE' ? '新增加碼活動規則' : '編輯加碼活動規則'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRuleModal(false)}
                  className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleRuleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    加碼活動名稱
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例: 行動支付精選加碼 3.3%、樂饗購指定餐飲加碼"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      專屬加碼回饋率 (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={ruleRate}
                      onChange={(e) => setRuleRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-stone-600 dark:text-stone-400">
                        每月回饋上限 ($)
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-stone-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!ruleHasCap}
                          onChange={(e) => setRuleHasCap(!e.target.checked)}
                          className="rounded text-[#E6F040]"
                        />
                        <span>無上限</span>
                      </label>
                    </div>
                    <input
                      type="number"
                      disabled={!ruleHasCap}
                      required={ruleHasCap}
                      placeholder={ruleHasCap ? '500' : '無上限'}
                      value={ruleHasCap ? ruleCap : ''}
                      onChange={(e) => setRuleCap(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040] disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* 指定通路與指定支付工具 */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      指定適用通路
                    </label>
                    <select
                      value={ruleChannelId}
                      onChange={(e) => setRuleChannelId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    >
                      <option value="">不限通路 (全部通用)</option>
                      {channels.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      指定支付工具
                    </label>
                    <select
                      value={ruleToolId}
                      onChange={(e) => setRuleToolId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    >
                      <option value="">不限工具 (實體/行動皆可)</option>
                      {tools.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 檔期有效區間 */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      檔期開始日期
                    </label>
                    <input
                      type="date"
                      required
                      value={ruleStartDate}
                      onChange={(e) => setRuleStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      檔期結束日期
                    </label>
                    <input
                      type="date"
                      required
                      value={ruleEndDate}
                      onChange={(e) => setRuleEndDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowRuleModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !ruleName.trim()}
                    className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                  >
                    {isSubmitting ? '儲存中...' : '確認儲存'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
