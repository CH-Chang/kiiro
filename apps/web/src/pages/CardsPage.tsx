import React, { useState, useEffect } from 'react';
import {
  Plus,
  CreditCard,
  Calendar,
  Sparkles,
  ChevronRight,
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
  Search,
  Upload,
  Link,
  Image as ImageIcon,
  Tag,
  ExternalLink,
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
import { BankLogo } from '../components/BankLogo.js';
import { APP_VERSION } from '../version.js';

// 卡面預設漸層色彩主題
export const CARD_GRADIENTS = [
  { id: 'emerald', label: '松綠墨韻', class: 'from-emerald-900 via-teal-950 to-stone-900' },
  { id: 'rose', label: '緋紅雅緻', class: 'from-rose-900 via-stone-900 to-zinc-950' },
  { id: 'indigo', label: '靛藍星夜', class: 'from-indigo-950 via-slate-900 to-stone-950' },
  { id: 'amber', label: '琥珀琉金', class: 'from-amber-900 via-stone-900 to-zinc-950' },
  { id: 'charcoal', label: '曜黑極簡', class: 'from-zinc-900 via-stone-900 to-black' },
  { id: 'ocean', label: '深藍冰曜', class: 'from-sky-900 via-blue-950 to-stone-950' },
];

export const CardsPage: React.FC = () => {
  // 核心資料狀態
  const [holdings, setHoldings] = useState<Card[]>([]);
  const [catalog, setCatalog] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 頁面視圖狀態：'HOLDINGS' (我的卡夾) | 'CATALOG' (卡片資料庫) | 'DETAIL' (卡片產品與活動詳情)
  const [activeTab, setActiveTab] = useState<'HOLDINGS' | 'CATALOG' | 'DETAIL'>('HOLDINGS');
  const [detailCardId, setDetailCardId] = useState<string | null>(null);

  // 篩選與搜尋
  const [bankFilter, setBankFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // 彈窗狀態
  const [showAddHoldingModal, setShowAddHoldingModal] = useState(false);
  const [showEditHoldingModal, setShowEditHoldingModal] = useState(false);
  const [targetHolding, setTargetHolding] = useState<Card | null>(null);

  const [showCreateCatalogModal, setShowCreateCatalogModal] = useState(false);
  const [showEditCatalogModal, setShowEditCatalogModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // 活動規則彈窗
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleModalMode, setRuleModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetRuleId, setTargetRuleId] = useState<string | null>(null);

  // ===== 表單 State =====
  // 1. 新增持卡表單 (從 catalog 挑選)
  const [holdingCatalogId, setHoldingCatalogId] = useState<string>('');
  const [holdingLast4, setHoldingLast4] = useState('');
  const [holdingExpiry, setHoldingExpiry] = useState('');
  const [holdingCycleDay, setHoldingCycleDay] = useState(10);
  const [holdingNote, setHoldingNote] = useState('');

  // 2. 卡片庫產品表單 (收錄新卡)
  const [catalogBankId, setCatalogBankId] = useState('');
  const [catalogBankName, setCatalogBankName] = useState('');
  const [catalogName, setCatalogName] = useState('');
  const [catalogCycleDay, setCatalogCycleDay] = useState(10);
  const [catalogBaseRate, setCatalogBaseRate] = useState(1.0);
  const [catalogColor, setCatalogColor] = useState(CARD_GRADIENTS[0].class);
  const [catalogImageType, setCatalogImageType] = useState<'NONE' | 'URL' | 'UPLOAD'>('NONE');
  const [catalogImageUrl, setCatalogImageUrl] = useState('');

  // 3. 活動規則表單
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

  // 當前詳情卡片
  const activeCard =
    (detailCardId && [...catalog, ...holdings].find((c) => c.id === detailCardId)) || null;

  // 圖片上傳處理
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showFeedback('error', '圖片檔案過大，請選擇 2MB 以下的檔案');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setCatalogImageUrl(result);
      setCatalogImageType('UPLOAD');
    };
    reader.readAsDataURL(file);
  };

  // ===== 操作處理：新增持卡 =====
  const handleAddHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holdingCatalogId) {
      showFeedback('error', '請選擇要收納的卡片');
      return;
    }
    const selectedCatalog = catalog.find((c) => c.id === holdingCatalogId);
    if (!selectedCatalog) return;

    setIsSubmitting(true);
    try {
      await api.createCard('default-user', {
        catalogCardId: selectedCatalog.id,
        bankId: selectedCatalog.bankId,
        bankName: selectedCatalog.bankName,
        cardName: selectedCatalog.cardName,
        billingCycleDay: holdingCycleDay,
        cardColor: selectedCatalog.cardColor,
        imageUrl: selectedCatalog.imageUrl,
        cardLastFour: holdingLast4.trim(),
        expiryDate: holdingExpiry.trim(),
        note: holdingNote.trim(),
      });
      showFeedback('success', `成功將 ${selectedCatalog.cardName} 加入我的卡夾！`);
      setShowAddHoldingModal(false);
      setHoldingCatalogId('');
      setHoldingLast4('');
      setHoldingExpiry('');
      setHoldingNote('');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '加入持卡失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 編輯持卡
  const handleUpdateHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetHolding) return;
    setIsSubmitting(true);
    try {
      await api.updateCard(targetHolding.id, {
        cardLastFour: holdingLast4.trim(),
        expiryDate: holdingExpiry.trim(),
        billingCycleDay: holdingCycleDay,
        note: holdingNote.trim(),
      });
      showFeedback('success', '持卡個人設定已成功更新！');
      setShowEditHoldingModal(false);
      setTargetHolding(null);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '更新持卡失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 移除持卡
  const handleDeleteHolding = async (holdingId: string) => {
    if (!window.confirm('確定要自卡夾中移除此張持卡嗎？此操作不會刪除公共卡片庫資料。')) return;
    setIsSubmitting(true);
    try {
      await api.deleteCard(holdingId);
      showFeedback('success', '已從卡夾移除卡片');
      setShowEditHoldingModal(false);
      setTargetHolding(null);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '移除失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===== 操作處理：卡片庫產品 (Catalog) =====
  const handleCreateCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catalogName.trim()) {
      showFeedback('error', '請輸入卡片名稱');
      return;
    }
    const bank = banks.find((b) => b.id === catalogBankId);
    const bankName = bank?.shortName || bank?.name || catalogBankName || '自訂銀行';

    setIsSubmitting(true);
    try {
      await api.createCatalogCard({
        bankId: catalogBankId || undefined,
        bankName,
        cardName: catalogName.trim(),
        billingCycleDay: catalogCycleDay,
        baseCashbackRate: catalogBaseRate,
        cardColor: catalogColor,
        imageUrl: catalogImageUrl.trim() || undefined,
      });
      showFeedback('success', `成功收錄 ${catalogName} 至卡片資料庫！`);
      setShowCreateCatalogModal(false);
      setCatalogName('');
      setCatalogImageUrl('');
      setCatalogImageType('NONE');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '收錄失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailCardId) return;
    if (!catalogName.trim()) {
      showFeedback('error', '請輸入卡片名稱');
      return;
    }
    const bank = banks.find((b) => b.id === catalogBankId);
    const bankName = bank?.shortName || bank?.name || catalogBankName || '自訂銀行';

    setIsSubmitting(true);
    try {
      await api.updateCard(detailCardId, {
        bankId: catalogBankId || undefined,
        bankName,
        cardName: catalogName.trim(),
        billingCycleDay: catalogCycleDay,
        baseCashbackRate: catalogBaseRate,
        cardColor: catalogColor,
        imageUrl: catalogImageUrl.trim() || undefined,
      });
      showFeedback('success', `卡片產品「${catalogName}」已更新！`);
      setShowEditCatalogModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '更新失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCatalog = async () => {
    if (!detailCardId) return;
    if (!window.confirm('確定要自系統資料庫中永久刪除這張卡片嗎？此操作將同時刪除所有關聯活動規則。')) return;
    setIsSubmitting(true);
    try {
      await api.deleteCatalogCard(detailCardId);
      showFeedback('success', '卡片已自資料庫刪除');
      setShowEditCatalogModal(false);
      setActiveTab('CATALOG');
      setDetailCardId(null);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '刪除失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===== 操作處理：活動規則 (CashbackRule) =====
  const handleOpenCreateRule = () => {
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

  const handleOpenEditRule = (rule: CashbackRule) => {
    setRuleModalMode('EDIT');
    setTargetRuleId(rule.id);
    setRuleName(rule.campaignName || rule.name || '');
    setRuleRate(Number(rule.rate ?? rule.bonusRate ?? 0));
    setRuleHasCap(rule.maxCashback !== undefined && rule.maxCashback !== null);
    setRuleCap(Number(rule.maxCashback ?? rule.monthlyCap ?? 500));
    setRuleChannelId(rule.channelId || '');
    setRuleToolId(rule.paymentToolId || '');
    setRuleStartDate(rule.startDate || '2026-01-01');
    setRuleEndDate(rule.endDate || '2026-12-31');
    setShowRuleModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailCardId) return;
    if (!ruleName.trim()) {
      showFeedback('error', '請填寫活動名稱');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: ruleName.trim(),
        campaignName: ruleName.trim(),
        rate: Number(ruleRate),
        bonusRate: Number(ruleRate),
        monthlyCap: ruleHasCap ? Number(ruleCap) : undefined,
        maxCashback: ruleHasCap ? Number(ruleCap) : undefined,
        channelId: ruleChannelId || undefined,
        paymentToolId: ruleToolId || undefined,
        startDate: ruleStartDate,
        endDate: ruleEndDate,
      };

      if (ruleModalMode === 'CREATE') {
        await api.addCardRule(detailCardId, payload);
        showFeedback('success', `成功建立活動規則「${ruleName}」`);
      } else if (targetRuleId) {
        await api.updateCardRule(targetRuleId, payload);
        showFeedback('success', `活動規則「${ruleName}」已更新`);
      }
      setShowRuleModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '儲存活動規則失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!window.confirm('確定要刪除這筆活動規則嗎？')) return;
    try {
      await api.deleteCardRule(ruleId);
      showFeedback('success', '活動規則已刪除');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '刪除失敗');
    }
  };

  // 篩選卡片庫
  const filteredCatalog = catalog.filter((card) => {
    if (bankFilter !== 'ALL' && card.bankId !== bankFilter && card.bank?.code !== bankFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchName = card.cardName.toLowerCase().includes(query);
      const matchBank = card.bankName.toLowerCase().includes(query);
      return matchName || matchBank;
    }
    return true;
  });

  return (
    <div className="relative min-h-screen bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100 p-4 sm:p-6 lg:p-8 font-sans transition-colors duration-200">
      {/* 左右側直書裝飾標語 (寬螢幕展卷) */}
      <div className="hidden lg:block fixed left-6 top-1/2 -translate-y-1/2 select-none pointer-events-none opacity-20 dark:opacity-15 font-serif text-xs tracking-[0.4em] writing-vertical text-stone-600 dark:text-stone-400">
        章節 02 / 05 · 卡夾策展 · 智慧鑑別
      </div>
      <div className="hidden lg:block fixed right-6 top-1/2 -translate-y-1/2 select-none pointer-events-none opacity-20 dark:opacity-15 font-serif text-xs tracking-[0.4em] writing-vertical text-stone-600 dark:text-stone-400">
        機敏防護 · 機構標章 · 權益輯錄
      </div>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* ===== 頂部導航列 ===== */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-8 bg-[#E6F040] rounded-xs shadow-xs" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {activeTab === 'HOLDINGS' && '我的信用卡夾'}
                  {activeTab === 'CATALOG' && '系統卡片資料庫'}
                  {activeTab === 'DETAIL' && '卡片權益與活動策展'}
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400 font-mono">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5 hidden sm:block">
                {activeTab === 'HOLDINGS' && '管理名下持卡，末四碼與到期日採用 AES-256 加密儲存'}
                {activeTab === 'CATALOG' && '收錄各大發卡銀行產品庫，管理常態基礎回饋與檔期活動'}
                {activeTab === 'DETAIL' && '維護卡片外觀設定、一般消費常態活動與各檔期加碼規則'}
              </p>
            </div>
          </div>

          {/* 右側頁面切換與快捷動作按鈕 */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {activeTab === 'HOLDINGS' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('CATALOG');
                    setSearchQuery('');
                    setBankFilter('ALL');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-200/80 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>前往卡片資料庫</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                    setShowAddHoldingModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-stone-900 text-white hover:bg-stone-800 dark:bg-[#E6F040] dark:text-stone-900 dark:hover:bg-[#d8e236] transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增持卡</span>
                </button>
              </>
            )}

            {activeTab === 'CATALOG' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('HOLDINGS')}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-200/80 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回我的卡夾</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (banks.length > 0) {
                      setCatalogBankId(banks[0].id);
                      setCatalogBankName(banks[0].shortName || banks[0].name);
                    }
                    setShowCreateCatalogModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-stone-900 text-white hover:bg-stone-800 dark:bg-[#E6F040] dark:text-stone-900 dark:hover:bg-[#d8e236] transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>收錄新卡片</span>
                </button>
              </>
            )}

            {activeTab === 'DETAIL' && (
              <button
                type="button"
                onClick={() => setActiveTab('CATALOG')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-200/80 hover:bg-stone-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回卡片資料庫</span>
              </button>
            )}
          </div>
        </header>

        {/* 提示訊息 */}
        <AnimatePresence>
          {feedbackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`p-3 rounded-xl text-xs font-medium flex items-center justify-between shadow-xs ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedbackMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedbackMsg.text}</span>
              </div>
              <button onClick={() => setFeedbackMsg(null)}>
                <X className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ========================================================
            視圖 1: 我的卡夾 (HOLDINGS)
            ======================================================== */}
        {activeTab === 'HOLDINGS' && (
          <div className="space-y-6">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-stone-400">
                <CreditCard className="w-8 h-8 animate-pulse text-[#E6F040]" />
                <span className="text-sm">正在載入您的信用卡夾...</span>
              </div>
            ) : holdings.length === 0 ? (
              <div className="py-16 px-4 text-center rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50 flex flex-col items-center justify-center max-w-lg mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 mb-4 shadow-inner">
                  <CreditCard className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold mb-1">您的卡夾目前空空如也</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mb-6 leading-relaxed">
                  點擊下方按鈕，直接從「系統卡片庫」快速挑選收納您的信用卡，或是前往卡片庫收錄專屬卡面。
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                      setShowAddHoldingModal(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white hover:bg-stone-800 dark:bg-[#E6F040] dark:text-stone-900 dark:hover:bg-[#d8e236] transition shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>從卡片庫挑選新增</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('CATALOG')}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  >
                    <Layers className="w-4 h-4" />
                    <span>瀏覽卡片資料庫</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {holdings.map((card) => {
                  const hasCustomImage = Boolean(card.imageUrl);
                  const activeRulesCount = card.rules ? card.rules.length : 0;

                  return (
                    <motion.div
                      key={card.id}
                      whileHover={{ y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="group cursor-pointer select-none"
                      onClick={() => {
                        setTargetHolding(card);
                        setHoldingLast4(card.cardLastFour || '');
                        setHoldingExpiry(card.expiryDate || '');
                        setHoldingCycleDay(card.billingCycleDay || 10);
                        setHoldingNote(card.note || '');
                        setShowEditHoldingModal(true);
                      }}
                    >
                      {/* 擬物信用卡容器 (修復跑版：固定比例 aspect-[1.586/1] 與防溢出) */}
                      <div
                        className={`w-full aspect-[1.586/1] min-h-[195px] rounded-2xl p-4 sm:p-5 shadow-md group-hover:shadow-xl relative flex flex-col justify-between overflow-hidden transition-all duration-300 border border-white/10 ${
                          hasCustomImage
                            ? 'bg-stone-900'
                            : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
                        }`}
                      >
                        {/* 自訂卡面背景圖 (若有) */}
                        {hasCustomImage && (
                          <div
                            className="absolute inset-0 bg-cover bg-center opacity-85 group-hover:opacity-95 transition-opacity"
                            style={{ backgroundImage: `url(${card.imageUrl})` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />
                          </div>
                        )}

                        {/* 卡面頂部：銀行 Logo 與結帳日 */}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <BankLogo
                            bank={card.bank}
                            bankName={card.bankName}
                            bankCode={card.bank?.code}
                            size="md"
                          />
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/15 text-[10px] text-stone-200">
                            <Calendar className="w-3 h-3 text-[#E6F040]" />
                            <span>每月 {card.billingCycleDay || 10} 日結帳</span>
                          </div>
                        </div>

                        {/* 卡面中央：晶片圖標與卡名 */}
                        <div className="relative z-10 my-auto flex items-center gap-3">
                          <div className="w-8 h-6 rounded bg-gradient-to-tr from-amber-200 to-amber-400 border border-amber-500/40 shadow-inner flex flex-col justify-around p-0.5 shrink-0 opacity-90">
                            <div className="w-full h-px bg-amber-800/40" />
                            <div className="w-full h-px bg-amber-800/40" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-bold text-white tracking-wide truncate drop-shadow-sm">
                              {card.cardName}
                            </h3>
                            <div className="text-[11px] text-stone-300 font-mono flex items-center gap-1.5 mt-0.5">
                              <ShieldCheck className="w-3 h-3 text-[#E6F040]" />
                              <span>{card.maskedLastFour || '•••• ••••'}</span>
                            </div>
                          </div>
                        </div>

                        {/* 卡面底部：到期日與活動徽章 */}
                        <div className="relative z-10 flex items-end justify-between text-xs text-stone-300 font-mono">
                          <div>
                            <span className="text-[9px] uppercase tracking-wider block text-stone-400">
                              EXP DATE
                            </span>
                            <span className="font-semibold text-white">
                              {card.expiryDate || '•• / ••'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-md text-[10px] font-sans font-medium text-white border border-white/20 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#E6F040]" />
                              {activeRulesCount} 項權益活動
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 卡片下方管理操作提示 */}
                      <div className="mt-2 px-1 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                        <span className="truncate max-w-[200px]">
                          {card.note ? `備註：${card.note}` : card.bankName}
                        </span>
                        <span className="text-[11px] text-stone-400 group-hover:text-stone-900 dark:group-hover:text-stone-200 transition flex items-center gap-0.5">
                          <span>持卡設定</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            視圖 2: 系統卡片資料庫 (CATALOG)
            ======================================================== */}
        {activeTab === 'CATALOG' && (
          <div className="space-y-6">
            {/* 搜尋與銀行篩選橫軸 */}
            <div className="space-y-3">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜尋卡片名稱、發卡銀行..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 focus:outline-hidden focus:ring-2 focus:ring-[#E6F040]"
                />
              </div>

              {/* 34 家發卡銀行篩選膠囊 */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => setBankFilter('ALL')}
                  className={`px-3 py-1 text-xs rounded-full whitespace-nowrap transition font-medium ${
                    bankFilter === 'ALL'
                      ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold'
                      : 'bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  全部銀行 ({catalog.length})
                </button>
                {banks.map((bank) => {
                  const count = catalog.filter(
                    (c) => c.bankId === bank.id || c.bankName === bank.shortName,
                  ).length;
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setBankFilter(bank.id)}
                      className={`px-2.5 py-1 text-xs rounded-full whitespace-nowrap transition flex items-center gap-1.5 ${
                        bankFilter === bank.id
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold'
                          : 'bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <BankLogo bank={bank} size="sm" />
                      <span>{bank.shortName}</span>
                      {count > 0 && <span className="opacity-60 text-[10px]">({count})</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 卡片庫清單 */}
            {filteredCatalog.length === 0 ? (
              <div className="py-16 text-center text-stone-500 dark:text-stone-400">
                <p className="text-sm">沒有找到符合搜尋條件的卡片</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setBankFilter('ALL');
                  }}
                  className="mt-2 text-xs text-[#b8c218] dark:text-[#E6F040] underline"
                >
                  清除篩選條件
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCatalog.map((card) => {
                  const hasCustomImage = Boolean(card.imageUrl);
                  const isOwned = holdings.some(
                    (h) => h.catalogCardId === card.id || h.cardName === card.cardName,
                  );
                  const rulesCount = card.rules ? card.rules.length : 0;
                  const baseRule = card.rules?.find((r) =>
                    (r.campaignName || r.name || '').includes('一般'),
                  );

                  return (
                    <div
                      key={card.id}
                      className="group bg-white dark:bg-stone-850 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between"
                    >
                      {/* 迷你擬物卡面預覽 */}
                      <div
                        className={`w-full aspect-[1.586/1] rounded-xl p-3.5 relative flex flex-col justify-between overflow-hidden shadow-xs ${
                          hasCustomImage
                            ? 'bg-stone-900'
                            : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
                        }`}
                      >
                        {hasCustomImage && (
                          <div
                            className="absolute inset-0 bg-cover bg-center opacity-85"
                            style={{ backgroundImage: `url(${card.imageUrl})` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />
                          </div>
                        )}
                        <div className="relative z-10 flex items-center justify-between">
                          <BankLogo bank={card.bank} bankName={card.bankName} size="sm" />
                          {isOwned && (
                            <span className="px-2 py-0.5 rounded-full bg-[#E6F040] text-stone-900 text-[10px] font-bold flex items-center gap-1 shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              已持有
                            </span>
                          )}
                        </div>
                        <div className="relative z-10">
                          <h4 className="text-sm font-bold text-white truncate drop-shadow-sm">
                            {card.cardName}
                          </h4>
                          <span className="text-[11px] text-stone-300">
                            {baseRule
                              ? `${baseRule.campaignName} ${baseRule.rate}%`
                              : `基礎一般回饋 ${card.baseCashbackRate}%`}
                          </span>
                        </div>
                        <div className="relative z-10 flex items-center justify-between text-[10px] text-stone-300">
                          <span>預設結帳日：每月 {card.billingCycleDay || 10} 日</span>
                          <span>{rulesCount} 檔期活動</span>
                        </div>
                      </div>

                      {/* 卡片動作列 */}
                      <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-800 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailCardId(card.id);
                            setActiveTab('DETAIL');
                          }}
                          className="font-medium text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>活動策展 ({rulesCount})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setHoldingCatalogId(card.id);
                            setHoldingCycleDay(card.billingCycleDay || 10);
                            setShowAddHoldingModal(true);
                          }}
                          className="px-3 py-1 rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs hover:opacity-90 transition flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>加入我的卡夾</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            視圖 3: 卡片詳情與活動策展 (DETAIL)
            ======================================================== */}
        {activeTab === 'DETAIL' && activeCard && (
          <div className="space-y-8">
            {/* 卡片外觀與基本設定卡 */}
            <div className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200 dark:border-stone-800 p-6 shadow-xs flex flex-col md:flex-row items-center gap-6">
              <div
                className={`w-full md:w-72 aspect-[1.586/1] rounded-2xl p-4 relative flex flex-col justify-between overflow-hidden shadow-lg shrink-0 ${
                  activeCard.imageUrl
                    ? 'bg-stone-900'
                    : `bg-gradient-to-br ${activeCard.cardColor || 'from-stone-900 to-stone-700'}`
                }`}
              >
                {activeCard.imageUrl && (
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-85"
                    style={{ backgroundImage: `url(${activeCard.imageUrl})` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />
                  </div>
                )}
                <div className="relative z-10 flex items-center justify-between">
                  <BankLogo bank={activeCard.bank} bankName={activeCard.bankName} size="md" />
                </div>
                <div className="relative z-10">
                  <h3 className="text-lg font-bold text-white tracking-wide truncate">
                    {activeCard.cardName}
                  </h3>
                </div>
                <div className="relative z-10 text-xs text-stone-300 flex justify-between">
                  <span>每月 {activeCard.billingCycleDay} 日結帳</span>
                  <span>{activeCard.rules?.length || 0} 項生效活動</span>
                </div>
              </div>

              <div className="flex-1 space-y-3 w-full">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">{activeCard.cardName}</h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      發卡機構：{activeCard.bankName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogBankId(activeCard.bankId || '');
                      setCatalogBankName(activeCard.bankName);
                      setCatalogName(activeCard.cardName);
                      setCatalogCycleDay(activeCard.billingCycleDay || 10);
                      setCatalogBaseRate(activeCard.baseCashbackRate || 1.0);
                      setCatalogColor(activeCard.cardColor || CARD_GRADIENTS[0].class);
                      setCatalogImageUrl(activeCard.imageUrl || '');
                      setCatalogImageType(activeCard.imageUrl ? 'URL' : 'NONE');
                      setShowEditCatalogModal(true);
                    }}
                    className="px-3 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>編輯卡片產品屬性</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/60 dark:border-stone-700/60">
                    <span className="text-stone-400 block mb-0.5">預設結帳週期</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                      每月 {activeCard.billingCycleDay} 日
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/60 dark:border-stone-700/60">
                    <span className="text-stone-400 block mb-0.5">收錄活動數量</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                      {activeCard.rules?.length || 0} 筆規則
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/60 dark:border-stone-700/60 col-span-2 sm:col-span-1">
                    <span className="text-stone-400 block mb-0.5">卡面自訂狀態</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200 truncate block">
                      {activeCard.imageUrl ? '已設定自訂圖示' : '色票漸層風格'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 活動策展專區 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#E6F040]" />
                    <span>回饋檔期與常態活動規則</span>
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    常態基礎回饋與指定通路加碼均作為活動規則管理，記帳時自動依最高回饋率進行試算。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateRule}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增活動規則</span>
                </button>
              </div>

              {/* 活動清單 */}
              {(!activeCard.rules || activeCard.rules.length === 0) ? (
                <div className="py-12 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30">
                  <p className="text-xs text-stone-500">目前尚無活動規則，請點擊上方按鈕建立。</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeCard.rules.map((rule) => {
                    const ruleRateNum = Number(rule.rate ?? rule.bonusRate ?? 0);
                    const channel = channels.find((ch) => ch.id === rule.channelId);
                    const tool = tools.find((t) => t.id === rule.paymentToolId);
                    const isBaseRegular = (rule.campaignName || rule.name || '').includes('一般');

                    return (
                      <div
                        key={rule.id}
                        className="p-4 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 shadow-xs flex flex-col justify-between gap-3 hover:border-stone-300 dark:hover:border-stone-700 transition"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                                  {rule.campaignName || rule.name}
                                </h4>
                                {isBaseRegular && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-medium">
                                    常態基礎
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-stone-500 dark:text-stone-400 block mt-0.5">
                                期間：{rule.startDate || '常態'} ~ {rule.endDate || '無期限'}
                              </span>
                            </div>
                            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                              +{ruleRateNum}%
                            </span>
                          </div>

                          {/* 標籤群 */}
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                            {channel ? (
                              <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                                通路：{channel.name}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400">
                                全通路適用
                              </span>
                            )}
                            {tool && (
                              <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                                支付：{tool.name}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                              上限：
                              {rule.maxCashback
                                ? `NT$ ${rule.maxCashback}/月`
                                : rule.monthlyCap
                                ? `NT$ ${rule.monthlyCap}/月`
                                : '無上限'}
                            </span>
                          </div>
                        </div>

                        {/* 操作按鈕 */}
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800 text-xs">
                          <button
                            type="button"
                            onClick={() => handleOpenEditRule(rule)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 transition"
                            title="編輯活動"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 transition"
                            title="刪除活動"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            MODAL 1: 新增持卡 (從卡片資料庫挑選加入)
            ======================================================== */}
        <AnimatePresence>
          {showAddHoldingModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-stone-850 rounded-2xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#E6F040]" />
                    <span>新增信用卡至卡夾</span>
                  </h3>
                  <button
                    onClick={() => setShowAddHoldingModal(false)}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleAddHolding} className="space-y-4 text-xs sm:text-sm">
                  {/* 選擇卡片產品 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        選擇系統收錄卡片
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddHoldingModal(false);
                          setActiveTab('CATALOG');
                        }}
                        className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline flex items-center gap-0.5"
                      >
                        <span>庫中沒有這張卡？前往建立</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <select
                      value={holdingCatalogId}
                      onChange={(e) => {
                        setHoldingCatalogId(e.target.value);
                        const sel = catalog.find((c) => c.id === e.target.value);
                        if (sel) setHoldingCycleDay(sel.billingCycleDay || 10);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      required
                    >
                      {catalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.bankName} - {c.cardName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 選用加密個人機敏資料 */}
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/60 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 font-medium">
                      <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                      <span>個人持卡資料（選填 · AES-256 加密存儲）</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">
                          卡片末四碼 (選填)
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="例如 3410"
                          value={holdingLast4}
                          onChange={(e) => setHoldingLast4(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-center tracking-widest"
                        />
                      </div>
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">
                          有效月年 MM/YY (選填)
                        </label>
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="12/28"
                          value={holdingExpiry}
                          onChange={(e) => setHoldingExpiry(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-center"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">
                          自訂結帳日 (1-31)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={holdingCycleDay}
                          onChange={(e) => setHoldingCycleDay(Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                        />
                      </div>
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">
                          自訂備註 / 暱稱
                        </label>
                        <input
                          type="text"
                          placeholder="如：加油主力卡"
                          value={holdingNote}
                          onChange={(e) => setHoldingNote(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setShowAddHoldingModal(false)}
                      className="px-4 py-2 text-xs rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50"
                    >
                      {isSubmitting ? '正在加入...' : '確認加入卡夾'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================
            MODAL 2: 編輯持卡個人資料
            ======================================================== */}
        <AnimatePresence>
          {showEditHoldingModal && targetHolding && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white dark:bg-stone-850 rounded-2xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <div className="flex items-center gap-2">
                    <BankLogo bank={targetHolding.bank} size="sm" />
                    <h3 className="text-base font-bold truncate">
                      持卡設定 · {targetHolding.cardName}
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      setShowEditHoldingModal(false);
                      setTargetHolding(null);
                    }}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleUpdateHolding} className="space-y-4 text-xs sm:text-sm">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/60 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 font-medium">
                      <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                      <span>個人持卡資料（AES-256 加密存儲）</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">末四碼</label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="例如 3410"
                          value={holdingLast4}
                          onChange={(e) => setHoldingLast4(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-center tracking-widest"
                        />
                      </div>
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">有效月年 MM/YY</label>
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="12/28"
                          value={holdingExpiry}
                          onChange={(e) => setHoldingExpiry(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono text-center"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">自訂結帳日</label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={holdingCycleDay}
                          onChange={(e) => setHoldingCycleDay(Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                        />
                      </div>
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">備註 / 暱稱</label>
                        <input
                          type="text"
                          placeholder="如：網購主力卡"
                          value={holdingNote}
                          onChange={(e) => setHoldingNote(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => handleDeleteHolding(targetHolding.id)}
                      className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>從卡夾移除</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditHoldingModal(false);
                          setTargetHolding(null);
                        }}
                        className="px-3.5 py-1.5 text-xs rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50"
                      >
                        {isSubmitting ? '儲存中...' : '儲存變更'}
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================
            MODAL 3: 收錄新卡片至卡片庫 (支援圖片上傳與網址)
            ======================================================== */}
        <AnimatePresence>
          {showCreateCatalogModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-stone-850 rounded-2xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#E6F040]" />
                    <span>收錄新卡片至資料庫</span>
                  </h3>
                  <button
                    onClick={() => setShowCreateCatalogModal(false)}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateCatalog} className="space-y-4 text-xs sm:text-sm">
                  {/* 發卡銀行選擇 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      發卡銀行 (34 家支援機構)
                    </label>
                    <select
                      value={catalogBankId}
                      onChange={(e) => {
                        setCatalogBankId(e.target.value);
                        const b = banks.find((item) => item.id === e.target.value);
                        if (b) setCatalogBankName(b.shortName || b.name);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                    >
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.name} ({b.shortName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 卡片名稱 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      卡片名稱
                    </label>
                    <input
                      type="text"
                      placeholder="例如：CUBE 卡、@GoGo 悠遊御璽卡"
                      value={catalogName}
                      onChange={(e) => setCatalogName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      required
                    />
                  </div>

                  {/* 基礎回饋與結帳日 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        常態一般消費基礎回饋 (%)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={catalogBaseRate}
                        onChange={(e) => setCatalogBaseRate(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        預設結帳日 (1-31)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={catalogCycleDay}
                        onChange={(e) => setCatalogCycleDay(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                      />
                    </div>
                  </div>

                  {/* 卡面外觀設定 (色票 vs 圖片上傳 / 貼網址) */}
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-stone-700 dark:text-stone-300">
                        卡面樣式自訂
                      </span>
                      <div className="flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('NONE')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'NONE'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          色票漸層
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('UPLOAD')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'UPLOAD'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          檔案上傳
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('URL')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'URL'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          圖片網址
                        </button>
                      </div>
                    </div>

                    {catalogImageType === 'NONE' && (
                      <div className="grid grid-cols-3 gap-2">
                        {CARD_GRADIENTS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setCatalogColor(g.class)}
                            className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                              catalogColor === g.class
                                ? 'border-[#E6F040] ring-2 ring-[#E6F040]/30'
                                : 'border-stone-200 dark:border-stone-700'
                            }`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-gradient-to-tr ${g.class}`} />
                            <span className="text-[11px] truncate">{g.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {catalogImageType === 'UPLOAD' && (
                      <div className="space-y-2">
                        <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-xl cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800 transition">
                          <Upload className="w-5 h-5 text-stone-400 mb-1" />
                          <span className="text-xs text-stone-600 dark:text-stone-400 font-medium">
                            點擊上傳卡面圖片 (支援 JPG, PNG, SVG, WebP)
                          </span>
                          <span className="text-[10px] text-stone-400 mt-0.5">上限 2MB</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                        {catalogImageUrl && (
                          <div className="flex items-center justify-between text-xs text-stone-500">
                            <span>圖片已就緒</span>
                            <button
                              type="button"
                              onClick={() => setCatalogImageUrl('')}
                              className="text-rose-500 hover:underline"
                            >
                              清除圖片
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {catalogImageType === 'URL' && (
                      <div className="space-y-2">
                        <div className="relative">
                          <Link className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                          <input
                            type="url"
                            placeholder="貼上卡面圖片網址 (https://...)"
                            value={catalogImageUrl}
                            onChange={(e) => setCatalogImageUrl(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {/* 即時預覽 */}
                    {catalogImageUrl && (
                      <div className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-700 flex items-center gap-3">
                        <img
                          src={catalogImageUrl}
                          alt="卡面預覽"
                          className="w-16 h-10 object-cover rounded-md shadow-xs border border-stone-200 dark:border-stone-700"
                        />
                        <span className="text-[11px] text-stone-500">
                          卡面圖片即時預覽（將自適應呈現）
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setShowCreateCatalogModal(false)}
                      className="px-4 py-2 text-xs rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50"
                    >
                      {isSubmitting ? '收錄中...' : '確認收錄至資料庫'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================
            MODAL 4: 新增/編輯活動規則
            ======================================================== */}
        <AnimatePresence>
          {showRuleModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white dark:bg-stone-850 rounded-2xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#E6F040]" />
                    <span>
                      {ruleModalMode === 'CREATE' ? '新增活動規則' : '編輯活動規則'}
                    </span>
                  </h3>
                  <button
                    onClick={() => setShowRuleModal(false)}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveRule} className="space-y-4 text-xs sm:text-sm">
                  {/* 活動名稱 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      活動名稱
                    </label>
                    <input
                      type="text"
                      placeholder="例如：全通路常態一般消費、指定串流影音加碼"
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      required
                    />
                  </div>

                  {/* 回饋率與上限 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        回饋百分比 (%)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={ruleRate}
                        onChange={(e) => setRuleRate(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold block text-stone-700 dark:text-stone-300">
                          每月回饋上限
                        </label>
                        <button
                          type="button"
                          onClick={() => setRuleHasCap(!ruleHasCap)}
                          className="text-[11px] text-stone-500 hover:underline"
                        >
                          {ruleHasCap ? '設為無上限' : '設有上限'}
                        </button>
                      </div>
                      {ruleHasCap ? (
                        <input
                          type="number"
                          min={1}
                          value={ruleCap}
                          onChange={(e) => setRuleCap(Number(e.target.value))}
                          placeholder="例如 500"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                        />
                      ) : (
                        <div className="w-full px-3 py-2 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-stone-400 text-center font-mono">
                          無上限
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 通路與支付工具指定 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        限定指定通路 (可選)
                      </label>
                      <select
                        value={ruleChannelId}
                        onChange={(e) => setRuleChannelId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      >
                        <option value="">全通路適用</option>
                        {channels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        限定支付工具 (可選)
                      </label>
                      <select
                        value={ruleToolId}
                        onChange={(e) => setRuleToolId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      >
                        <option value="">全部支付方式</option>
                        {tools.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 活動檔期起訖日 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        開始日期
                      </label>
                      <input
                        type="date"
                        value={ruleStartDate}
                        onChange={(e) => setRuleStartDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        結束日期
                      </label>
                      <input
                        type="date"
                        value={ruleEndDate}
                        onChange={(e) => setRuleEndDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setShowRuleModal(false)}
                      className="px-4 py-2 text-xs rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50"
                    >
                      {isSubmitting ? '儲存中...' : '儲存活動'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================
            MODAL 5: 編輯卡片庫產品屬性 (支援修改外觀/圖片與刪除)
            ======================================================== */}
        <AnimatePresence>
          {showEditCatalogModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-stone-850 rounded-2xl p-6 shadow-xl border border-stone-200 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-[#E6F040]" />
                    <span>編輯卡片產品屬性</span>
                  </h3>
                  <button
                    onClick={() => setShowEditCatalogModal(false)}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleUpdateCatalog} className="space-y-4 text-xs sm:text-sm">
                  {/* 發卡銀行 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      發卡機構
                    </label>
                    <select
                      value={catalogBankId}
                      onChange={(e) => {
                        setCatalogBankId(e.target.value);
                        const b = banks.find((item) => item.id === e.target.value);
                        if (b) setCatalogBankName(b.shortName || b.name);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                    >
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.name} ({b.shortName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 卡片名稱 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      卡片名稱
                    </label>
                    <input
                      type="text"
                      value={catalogName}
                      onChange={(e) => setCatalogName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800"
                      required
                    />
                  </div>

                  {/* 結帳日 */}
                  <div className="space-y-1">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      預設結帳日 (1-31)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={catalogCycleDay}
                      onChange={(e) => setCatalogCycleDay(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 font-mono"
                    />
                  </div>

                  {/* 卡面外觀設定 */}
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-stone-700 dark:text-stone-300">
                        卡面樣式自訂
                      </span>
                      <div className="flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('NONE')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'NONE'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          色票漸層
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('UPLOAD')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'UPLOAD'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          檔案上傳
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatalogImageType('URL')}
                          className={`px-2 py-0.5 rounded ${
                            catalogImageType === 'URL'
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          圖片網址
                        </button>
                      </div>
                    </div>

                    {catalogImageType === 'NONE' && (
                      <div className="grid grid-cols-3 gap-2">
                        {CARD_GRADIENTS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => {
                              setCatalogColor(g.class);
                              setCatalogImageUrl('');
                            }}
                            className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                              catalogColor === g.class && !catalogImageUrl
                                ? 'border-[#E6F040] ring-2 ring-[#E6F040]/30'
                                : 'border-stone-200 dark:border-stone-700'
                            }`}
                          >
                            <div className={`w-4 h-4 rounded-full bg-gradient-to-tr ${g.class}`} />
                            <span className="text-[11px] truncate">{g.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {catalogImageType === 'UPLOAD' && (
                      <div className="space-y-2">
                        <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-xl cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800 transition">
                          <Upload className="w-5 h-5 text-stone-400 mb-1" />
                          <span className="text-xs text-stone-600 dark:text-stone-400 font-medium">
                            點擊上傳更換卡面圖片 (上限 2MB)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}

                    {catalogImageType === 'URL' && (
                      <div className="space-y-2">
                        <div className="relative">
                          <Link className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                          <input
                            type="url"
                            placeholder="貼上卡面圖片網址 (https://...)"
                            value={catalogImageUrl}
                            onChange={(e) => setCatalogImageUrl(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {catalogImageUrl && (
                      <div className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-700 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img
                            src={catalogImageUrl}
                            alt="預覽"
                            className="w-16 h-10 object-cover rounded-md border"
                          />
                          <span className="text-[11px] text-stone-500">自訂卡面圖片生效中</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCatalogImageUrl('')}
                          className="text-xs text-rose-500 hover:underline"
                        >
                          清除圖片
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={handleDeleteCatalog}
                      className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>自資料庫刪除此卡</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEditCatalogModal(false)}
                        className="px-4 py-2 text-xs rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50"
                      >
                        {isSubmitting ? '更新中...' : '儲存產品設定'}
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
