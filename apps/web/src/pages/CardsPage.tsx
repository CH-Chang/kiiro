import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  CreditCard,
  Calendar,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  X,
  Clock,
  Layers,
  ShieldCheck,
  Lock,
  Edit3,
  Trash2,
  ArrowLeft,
  ArrowRight,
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
  Link as LinkIcon,
  Image as ImageIcon,
  Tag,
  Settings,
  Shield,
  SlidersHorizontal,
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

// 階梯入場動態
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.03,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 420,
      damping: 32,
    },
  },
};

// 雜誌風優雅骨架屏載入動畫元件
const CardSkeletonGrid: React.FC<{ count?: number; showBankBar?: boolean }> = ({
  count = 8,
  showBankBar = true,
}) => (
  <div className="space-y-6">
    {/* 頂部載入提示微動態 */}
    <div className="flex items-center justify-between pb-1">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E6F040] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#d4de2a]" />
        </span>
        <span className="text-[11px] font-mono tracking-widest uppercase text-stone-400 dark:text-stone-500">
          ARCHIVE SYNCHRONIZING · 正在檢索卡冊資產...
        </span>
      </div>
      <div className="h-3 w-16 bg-stone-200/70 dark:bg-stone-800/80 rounded animate-pulse" />
    </div>

    {/* 銀行篩選骨架 */}
    {showBankBar && (
      <div className="bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="h-8 w-44 bg-stone-200/80 dark:bg-stone-800/80 rounded-xl animate-pulse" />
          <div className="h-8 w-28 bg-stone-200/80 dark:bg-stone-800/80 rounded-xl animate-pulse" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div
              key={i}
              className="h-6 w-20 rounded-full bg-stone-200/60 dark:bg-stone-800/60 animate-pulse"
            />
          ))}
        </div>
      </div>
    )}

    {/* 緊湊擬物卡面格狀骨架 */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-3.5 space-y-3 shadow-xs"
        >
          {/* 卡面骨架 (1.586:1 黃金比例) */}
          <div className="w-full aspect-[1.586/1] rounded-xl bg-stone-200/70 dark:bg-stone-800/70 p-3.5 flex flex-col justify-between relative overflow-hidden animate-pulse">
            <div className="flex items-center justify-between">
              <div className="w-6 h-6 rounded-full bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-14 h-3.5 rounded-full bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
            <div className="space-y-1.5 my-auto">
              <div className="w-28 h-4 rounded bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-16 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
            <div className="flex items-center justify-between">
              <div className="w-16 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
              <div className="w-12 h-2.5 rounded bg-stone-300/80 dark:bg-stone-700/80" />
            </div>
          </div>
          {/* 卡片下方控制骨架 */}
          <div className="flex items-center justify-between pt-1">
            <div className="w-16 h-3 rounded bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
            <div className="w-12 h-5 rounded-lg bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const CardsPage: React.FC = () => {
  // 核心資料狀態
  const [holdings, setHoldings] = useState<Card[]>([]);
  const [catalog, setCatalog] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 視圖狀態：'HOLDINGS' (我的卡夾) | 'CATALOG' (卡片資料庫) | 'DETAIL' (卡片權益活動策展)
  const [activeTab, setActiveTab] = useState<'HOLDINGS' | 'CATALOG' | 'DETAIL'>('HOLDINGS');
  const [detailCardId, setDetailCardId] = useState<string | null>(null);

  // 我的卡夾：半圓輪盤卡夾當前選中卡片索引 (支援滑鼠滾輪與點選)
  const [selectedHoldingIndex, setSelectedHoldingIndex] = useState<number>(0);
  const isWheelingRef = React.useRef(false);

  const handleHoldingWheel = (e: React.WheelEvent) => {
    if (holdings.length <= 1 || isWheelingRef.current) return;
    if (Math.abs(e.deltaY) < 10) return;
    isWheelingRef.current = true;
    if (e.deltaY > 0) {
      // 向下滾動 -> 切換下一張
      setSelectedHoldingIndex((prev) => (prev < holdings.length - 1 ? prev + 1 : 0));
    } else {
      // 向上滾動 -> 切換上一張
      setSelectedHoldingIndex((prev) => (prev > 0 ? prev - 1 : holdings.length - 1));
    }
    setTimeout(() => {
      isWheelingRef.current = false;
    }, 180);
  };

  const handlePrevHolding = () => {
    setSelectedHoldingIndex((prev) => (prev > 0 ? prev - 1 : holdings.length - 1));
  };

  const handleNextHolding = () => {
    setSelectedHoldingIndex((prev) => (prev < holdings.length - 1 ? prev + 1 : 0));
  };

  // 篩選與搜尋
  const [bankFilter, setBankFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllBanks, setShowAllBanks] = useState(false);

  // 彈窗狀態
  const [showAddHoldingModal, setShowAddHoldingModal] = useState(false);
  const [showEditHoldingModal, setShowEditHoldingModal] = useState(false);
  const [targetHolding, setTargetHolding] = useState<Card | null>(null);

  // 步驟式收錄卡片嚮導 (Step Wizard)
  const [showCreateCatalogModal, setShowCreateCatalogModal] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardBankSearch, setWizardBankSearch] = useState('');

  // 編輯卡片庫卡片彈窗
  const [showEditCatalogModal, setShowEditCatalogModal] = useState(false);

  // 活動規則彈窗
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleModalMode, setRuleModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetRuleId, setTargetRuleId] = useState<string | null>(null);

  // ===== 表單 State =====
  // 1. 新增持卡 (從 catalog 挑選加入)
  const [holdingCatalogId, setHoldingCatalogId] = useState<string>('');
  const [holdingLast4, setHoldingLast4] = useState('');
  const [holdingExpiry, setHoldingExpiry] = useState('');
  const [holdingCycleDay, setHoldingCycleDay] = useState(10);
  const [holdingNote, setHoldingNote] = useState('');

  // 2. 卡片庫產品 (收錄新卡，不包含預設結帳日)
  const [catalogBankId, setCatalogBankId] = useState('');
  const [catalogBankName, setCatalogBankName] = useState('');
  const [catalogName, setCatalogName] = useState('');
  const [catalogBaseRate, setCatalogBaseRate] = useState(1.0);
  const [catalogColor, setCatalogColor] = useState(CARD_GRADIENTS[0].class);
  const [catalogImageType, setCatalogImageType] = useState<'NONE' | 'URL' | 'UPLOAD'>('NONE');
  const [catalogImageUrl, setCatalogImageUrl] = useState('');

  // 3. 活動規則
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

  const activeCard =
    (detailCardId && [...catalog, ...holdings].find((c) => c.id === detailCardId)) || null;

  // 圖片上傳 (轉 Base64)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showFeedback('error', '圖片大小請限制在 2MB 以下');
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

  // 打開新增卡片向導 (重置為步驟 1)
  const handleOpenCreateWizard = () => {
    if (banks.length > 0) {
      setCatalogBankId(banks[0].id);
      setCatalogBankName(banks[0].shortName || banks[0].name);
    }
    setCatalogName('');
    setCatalogBaseRate(1.0);
    setCatalogColor(CARD_GRADIENTS[0].class);
    setCatalogImageType('NONE');
    setCatalogImageUrl('');
    setWizardStep(1);
    setWizardBankSearch('');
    setShowCreateCatalogModal(true);
  };

  // 打開編輯卡片產品彈窗
  const handleOpenEditCatalog = (card: Card, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDetailCardId(card.id);
    setCatalogBankId(card.bankId || '');
    setCatalogBankName(card.bankName);
    setCatalogName(card.cardName);
    setCatalogBaseRate(card.baseCashbackRate || 1.0);
    setCatalogColor(card.cardColor || CARD_GRADIENTS[0].class);
    setCatalogImageUrl(card.imageUrl || '');
    setCatalogImageType(card.imageUrl ? 'URL' : 'NONE');
    setShowEditCatalogModal(true);
  };

  // 新增持卡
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
      showFeedback('success', `成功將「${selectedCatalog.cardName}」收納進我的卡夾`);
      setShowAddHoldingModal(false);
      setHoldingCatalogId('');
      setHoldingLast4('');
      setHoldingExpiry('');
      setHoldingNote('');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '收納失敗');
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
    if (!window.confirm('確定要從卡夾中移除此張持卡嗎？此操作不會刪除公共卡片庫的卡片產品。')) return;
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

  // 完成嚮導：收錄新卡片至資料庫
  const handleCreateCatalog = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
        baseCashbackRate: catalogBaseRate,
        cardColor: catalogColor,
        imageUrl: catalogImageUrl.trim() || undefined,
      });
      showFeedback('success', `成功收錄「${catalogName}」至系統資料庫！`);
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

  // 更新卡片庫產品屬性 (修復卡面更換、圖片網址儲存無效問題)
  const handleUpdateCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailCardId) return;
    if (!catalogName.trim()) {
      showFeedback('error', '請輸入卡片名稱');
      return;
    }
    const bank = banks.find((b) => b.id === catalogBankId);
    const bankName = bank?.shortName || bank?.name || catalogBankName || '自訂銀行';

    // 若使用者選擇「色票漸層」或無圖片，傳空字串清空圖片；若為 URL 或 UPLOAD，傳送網址或 Base64
    const resolvedImageUrl =
      catalogImageType === 'URL' || catalogImageType === 'UPLOAD'
        ? catalogImageUrl.trim()
        : '';

    setIsSubmitting(true);
    try {
      const updated = await api.updateCard(detailCardId, {
        bankId: catalogBankId || undefined,
        bankName,
        cardName: catalogName.trim(),
        baseCashbackRate: catalogBaseRate,
        cardColor: catalogColor,
        imageUrl: resolvedImageUrl,
      });

      // 樂觀更新狀態確保卡面清單即時反映
      setCatalog((prev) =>
        prev.map((c) => (c.id === detailCardId ? { ...c, ...updated, imageUrl: resolvedImageUrl } : c)),
      );
      setHoldings((prev) =>
        prev.map((h) =>
          h.catalogCardId === detailCardId
            ? { ...h, cardName: updated.cardName, cardColor: updated.cardColor, imageUrl: resolvedImageUrl }
            : h,
        ),
      );

      showFeedback('success', `卡片「${catalogName}」外觀與屬性已成功儲存！`);
      setShowEditCatalogModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '更新失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 標記卡片下市 / 恢復上市 (下市不刪除既有個人持卡)
  const handleToggleDiscontinued = async (cardId: string, currentDiscontinued: boolean) => {
    setIsSubmitting(true);
    try {
      await api.updateCard(cardId, {
        isDiscontinued: !currentDiscontinued,
      });
      showFeedback(
        'success',
        !currentDiscontinued
          ? '卡片已標記為「已下市/停發」（既有持有者不受影響，新用戶無法再收錄）'
          : '卡片已恢復為「發行中」狀態',
      );
      setShowEditCatalogModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '更新下市狀態失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 永久刪除卡片庫產品 (警告並連帶刪除所有連結之個人持卡)
  const handleDeleteCatalog = async (targetId?: string) => {
    const idToDelete = targetId || detailCardId;
    if (!idToDelete) return;
    const targetCard = [...catalog, ...holdings].find((c) => c.id === idToDelete);
    const cardTitle = targetCard?.cardName || '此卡片';

    const confirmed = window.confirm(
      `【永久刪除警告】\n確定要永久刪除「${cardTitle}」嗎？\n\n⚠️ 注意：此操作將同時刪除所有使用者的對應持卡紀錄與關聯活動規則！\n若只想停止新用戶申請，建議使用「標記下市」。`,
    );
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      await api.deleteCatalogCard(idToDelete);
      showFeedback('success', `卡片「${cardTitle}」及其所有關聯持卡已徹底自資料庫刪除`);
      setShowEditCatalogModal(false);
      if (detailCardId === idToDelete) {
        setDetailCardId(null);
        setActiveTab('CATALOG');
      }
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '刪除失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 活動規則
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

  // 卡片庫活動設定狀態篩選 ('ALL' | 'HAS_RULES' | 'NO_RULES')
  const [catalogActivityFilter, setCatalogActivityFilter] = useState<'ALL' | 'HAS_RULES' | 'NO_RULES'>('ALL');
  const [catalogPage, setCatalogPage] = useState(1);
  const CATALOG_PAGE_SIZE = 24;

  // 篩選卡片庫
  const filteredCatalog = useMemo(() => {
    return catalog.filter((card) => {
      if (bankFilter !== 'ALL' && card.bankId !== bankFilter && card.bank?.code !== bankFilter) {
        return false;
      }
      const hasRules = Boolean(card.rules && card.rules.length > 0);
      if (catalogActivityFilter === 'HAS_RULES' && !hasRules) {
        return false;
      }
      if (catalogActivityFilter === 'NO_RULES' && hasRules) {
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
  }, [catalog, bankFilter, catalogActivityFilter, searchQuery]);

  // 重設分頁
  useEffect(() => {
    setCatalogPage(1);
  }, [searchQuery, bankFilter, catalogActivityFilter]);

  const totalCatalogPages = Math.max(1, Math.ceil(filteredCatalog.length / CATALOG_PAGE_SIZE));
  const currentCatalogPage = Math.min(catalogPage, totalCatalogPages);

  const pagedCatalog = useMemo(() => {
    const start = (currentCatalogPage - 1) * CATALOG_PAGE_SIZE;
    return filteredCatalog.slice(start, start + CATALOG_PAGE_SIZE);
  }, [filteredCatalog, currentCatalogPage, CATALOG_PAGE_SIZE]);

  // 統計已設定活動與未設定活動卡片數量
  const catalogStats = useMemo(() => {
    let hasRulesCount = 0;
    for (const c of catalog) {
      if (c.rules && c.rules.length > 0) hasRulesCount++;
    }
    return {
      total: catalog.length,
      hasRules: hasRulesCount,
      noRules: catalog.length - hasRulesCount,
    };
  }, [catalog]);

  // 嚮導中的銀行即時過濾
  const wizardFilteredBanks = banks.filter((b) => {
    if (!wizardBankSearch.trim()) return true;
    const q = wizardBankSearch.trim().toLowerCase();
    return (
      b.code.includes(q) ||
      b.name.toLowerCase().includes(q) ||
      b.shortName.toLowerCase().includes(q)
    );
  });

  // 當前選取的銀行物件 (供嚮導預覽)
  const currentWizardBank = banks.find((b) => b.id === catalogBankId) || banks[0];

  // 頂部發卡銀行切換列表 (多橫列，預設顯示前 15 家，或展開全部 50 家)
  const displayedBanks = showAllBanks ? banks : banks.slice(0, 15);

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

        {/* 頂部索引與操作列 */}
        <header className="mb-6 sm:mb-8">
          {/* 電腦端桌面專屬大標題 */}
          <div className="hidden md:flex flex-row items-end justify-between gap-6 pb-6 border-b border-stone-200/60 dark:border-stone-800/80">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#E6F040]" />
                <span className="text-xs uppercase tracking-[0.25em] text-stone-400 dark:text-stone-400 font-medium">
                  Cards & Rewards Archive
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                {activeTab === 'HOLDINGS' && '我的信用卡夾'}
                {activeTab === 'CATALOG' && '卡片資料庫'}
                {activeTab === 'DETAIL' && '卡片權益策展'}
              </h1>
              <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                {activeTab === 'HOLDINGS' && '管理名下持卡，末四碼與到期日均以 AES-256 加密存儲，守護敏感隱私'}
                {activeTab === 'CATALOG' && '收錄各大發卡銀行產品，管理全通路常態基礎回饋與指定檔期活動'}
                {activeTab === 'DETAIL' && '維護卡片外觀設定、一般消費常態活動與各檔期加碼規則'}
              </p>
            </div>

            {/* 電腦端快捷動作按鈕 */}
            <div className="flex items-center gap-2.5">
              {activeTab === 'HOLDINGS' && (
                <>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setActiveTab('CATALOG');
                      setSearchQuery('');
                      setBankFilter('ALL');
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
                  >
                    <Layers className="w-3.5 h-3.5 stroke-[2]" />
                    <span>前往卡片資料庫</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                      setShowAddHoldingModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>新增持卡</span>
                  </motion.button>
                </>
              )}

              {activeTab === 'CATALOG' && (
                <>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setActiveTab('HOLDINGS')}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 stroke-[2]" />
                    <span>返回我的卡夾</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleOpenCreateWizard}
                    className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>收錄新卡片</span>
                  </motion.button>
                </>
              )}

              {activeTab === 'DETAIL' && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveTab('CATALOG')}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
                >
                  <ArrowLeft className="w-3.5 h-3.5 stroke-[2]" />
                  <span>返回卡片資料庫</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* 手機端精簡操作欄 */}
          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {activeTab === 'HOLDINGS' && '我的卡夾'}
                {activeTab === 'CATALOG' && '卡片資料庫'}
                {activeTab === 'DETAIL' && '活動策展'}
              </span>
              <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                {activeTab === 'HOLDINGS' ? `${holdings.length} 張` : `${catalog.length} 種`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'HOLDINGS' && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('CATALOG')}
                    className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                    title="卡片資料庫"
                  >
                    <Layers className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                      setShowAddHoldingModal(true);
                    }}
                    className="px-2.5 py-1 rounded-full bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>新增</span>
                  </button>
                </>
              )}

              {activeTab === 'CATALOG' && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('HOLDINGS')}
                    className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                    title="返回我的卡夾"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateWizard}
                    className="px-2.5 py-1 rounded-full bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>收錄</span>
                  </button>
                </>
              )}

              {activeTab === 'DETAIL' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('CATALOG')}
                  className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                  title="返回資料庫"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* ========================================================
            視圖 1: 我的卡夾 (HOLDINGS)
            ======================================================== */}
        {activeTab === 'HOLDINGS' && (
          <div className="space-y-6">
            {isLoading ? (
              <CardSkeletonGrid count={4} showBankBar={false} />
            ) : holdings.length === 0 ? (
              <div className="py-16 px-4 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-white/40 dark:bg-stone-850/40 flex flex-col items-center justify-center max-w-lg mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400 mb-4 shadow-inner">
                  <CreditCard className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold mb-1">您的卡夾目前尚無卡片</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mb-6 leading-relaxed">
                  點擊下方按鈕，直接從系統資料庫挑選收納您的信用卡，或是前往資料庫收錄專屬新卡。
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                      setShowAddHoldingModal(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-stone-900 text-white hover:bg-stone-800 dark:bg-[#E6F040] dark:text-stone-900 dark:hover:bg-[#d8e236] transition shadow-xs"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>從卡片庫挑選新增</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('CATALOG')}
                    className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-xl border border-stone-200/80 dark:border-stone-700/80 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  >
                    <Layers className="w-4 h-4" />
                    <span>瀏覽卡片資料庫</span>
                  </button>
                </div>
              </div>
            ) : (
              /* ===== 左右雙欄：左側半圓輪盤卡夾 (滾輪切換) + 右側活動資訊 ===== */
              (() => {
                const activeHolding = holdings[selectedHoldingIndex] || holdings[0];
                const activeHoldingRules = activeHolding?.rules || [];
                const hasCustomImage = Boolean(activeHolding?.imageUrl);

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* ========================================================
                        左欄 (5 欄)：半圓輪盤互動卡夾 (支援滑鼠滾輪 & 點選)
                        ======================================================== */}
                    <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center">
                      {/* 輪盤操作提示與切換指示列 */}
                      <div className="w-full flex items-center justify-between pb-3 border-b border-stone-200/80 dark:border-stone-800/80 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                            0{selectedHoldingIndex + 1} / 0{holdings.length}
                          </span>
                          <span className="text-[11px] text-stone-400">· 滾輪切換卡片 ⇅</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handlePrevHolding}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700/80 text-stone-500 hover:text-stone-900 dark:hover:text-white hover:border-[#E6F040] transition"
                            title="上一張卡片"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleNextHolding}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700/80 text-stone-500 hover:text-stone-900 dark:hover:text-white hover:border-[#E6F040] transition"
                            title="下一張卡片"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (catalog.length > 0) setHoldingCatalogId(catalog[0].id);
                              setShowAddHoldingModal(true);
                            }}
                            className="ml-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>新增持卡</span>
                          </button>
                        </div>
                      </div>

                      {/* 半圓軌道舞台 (滑鼠滾輪直接在該區域滾動切換) */}
                      <div
                        onWheel={handleHoldingWheel}
                        className="relative w-full h-[400px] sm:h-[440px] flex items-center justify-center select-none overflow-hidden touch-none my-2 cursor-grab active:cursor-grabbing"
                      >
                        {/* 左側半圓導軌示意光弧 */}
                        <div className="absolute -left-32 sm:-left-36 top-1/2 -translate-y-1/2 w-[380px] sm:w-[440px] h-[380px] sm:h-[440px] rounded-full border-2 border-dashed border-[#E6F040]/35 dark:border-[#E6F040]/25 pointer-events-none" />

                        {/* 卡片沿著半圓弧排列 (卡面上不印文字，純展示精緻卡面) */}
                        {holdings.map((card, idx) => {
                          const offset = idx - selectedHoldingIndex;
                          if (Math.abs(offset) > 2) return null;
                          const isSelected = offset === 0;

                          // 幾何半圓座標轉換
                          let translateY = 0;
                          let translateX = 0;
                          let rotate = 0;
                          let scale = 1;
                          let zIndex = 30;
                          let opacity = 1;

                          if (isSelected) {
                            translateY = 0;
                            translateX = 28;
                            rotate = 0;
                            scale = 1.05;
                            zIndex = 30;
                            opacity = 1;
                          } else if (offset === -1) {
                            translateY = -110;
                            translateX = -12;
                            rotate = -13;
                            scale = 0.88;
                            zIndex = 20;
                            opacity = 0.72;
                          } else if (offset === 1) {
                            translateY = 110;
                            translateX = -12;
                            rotate = 13;
                            scale = 0.88;
                            zIndex = 20;
                            opacity = 0.72;
                          } else if (offset === -2) {
                            translateY = -205;
                            translateX = -55;
                            rotate = -24;
                            scale = 0.75;
                            zIndex = 10;
                            opacity = 0.38;
                          } else if (offset === 2) {
                            translateY = 205;
                            translateX = -55;
                            rotate = 24;
                            scale = 0.75;
                            zIndex = 10;
                            opacity = 0.38;
                          }

                          return (
                            <motion.div
                              key={card.id}
                              animate={{
                                y: translateY,
                                x: translateX,
                                rotate: rotate,
                                scale: scale,
                                opacity: opacity,
                                zIndex: zIndex,
                              }}
                              transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                              onClick={() => setSelectedHoldingIndex(idx)}
                              className={`absolute w-60 sm:w-68 aspect-[1.586/1] rounded-2xl cursor-pointer select-none overflow-hidden transition-all duration-300 ${
                                isSelected
                                  ? 'ring-2 ring-[#E6F040] shadow-[0_16px_36px_rgba(0,0,0,0.35),0_0_25px_rgba(230,240,64,0.22)]'
                                  : 'hover:opacity-90 shadow-md'
                              }`}
                            >
                              {/* 卡面純淨呈現：不覆蓋文字 */}
                              {card.imageUrl ? (
                                <>
                                  <img
                                    src={card.imageUrl}
                                    alt={card.cardName}
                                    className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
                                  />
                                  <div className="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 transition-opacity duration-300" />
                                </>
                              ) : (
                                <div
                                  className={`absolute inset-0 bg-gradient-to-br ${
                                    card.cardColor || 'from-stone-900 to-stone-700'
                                  }`}
                                />
                              )}

                              {/* 僅保留晶片與右上狀態標籤 */}
                              <div className="relative z-10 p-3.5 h-full flex flex-col justify-between pointer-events-none">
                                <div className="flex items-center justify-between">
                                  <div className="w-6 h-4.5 rounded bg-gradient-to-tr from-amber-200 to-amber-400 border border-amber-500/30 opacity-80" />
                                  {card.isDiscontinued && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[9px] font-bold shadow-xs">
                                      已停發
                                    </span>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>

                      {/* 卡面下方：銀行 Logo、名稱、卡名、敏感資訊與操作按鈕 */}
                      {activeHolding && (
                        <div className="w-full bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 shadow-xs space-y-3 mt-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <BankLogo bank={activeHolding.bank} bankName={activeHolding.bankName} size="md" />
                              <div>
                                <span className="text-xs text-stone-500 dark:text-stone-400 font-medium block">
                                  {activeHolding.bankName}
                                </span>
                                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                                  {activeHolding.cardName}
                                </h3>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setTargetHolding(activeHolding);
                                  setHoldingLast4(activeHolding.cardLastFour || '');
                                  setHoldingExpiry(activeHolding.expiryDate || '');
                                  setHoldingCycleDay(activeHolding.billingCycleDay || 10);
                                  setHoldingNote(activeHolding.note || '');
                                  setShowEditHoldingModal(true);
                                }}
                                className="px-3 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1 font-medium"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>持卡設定</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 dark:border-stone-800 text-center font-mono">
                            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                              <span className="text-[10px] text-stone-400 block mb-0.5 font-sans">末四碼</span>
                              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                                {activeHolding.maskedLastFour || '•••• ••••'}
                              </span>
                            </div>
                            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                              <span className="text-[10px] text-stone-400 block mb-0.5 font-sans">到期日</span>
                              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                                {activeHolding.expiryDate || '••/••'}
                              </span>
                            </div>
                            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                              <span className="text-[10px] text-stone-400 block mb-0.5 font-sans">結帳日</span>
                              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                                每期 {activeHolding.billingCycleDay || 10} 日
                              </span>
                            </div>
                          </div>

                          {activeHolding.note && (
                            <p className="text-xs text-stone-500 dark:text-stone-400 italic px-1">
                              備註：{activeHolding.note}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* ========================================================
                        右欄 (7 欄)：選中卡片的活動策展資訊專區
                        ======================================================== */}
                    <div className="lg:col-span-6 xl:col-span-7 space-y-4">
                      {/* 右欄頂部：活動資訊標題與常態回饋 */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 shadow-xs">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Sparkles className="w-4 h-4 text-[#E6F040]" />
                            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                              權益與回饋活動輯錄
                            </h3>
                            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] font-semibold">
                              {activeHoldingRules.length} 檔生效中
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 dark:text-stone-400">
                            常態基礎回饋 {activeHolding.baseCashbackRate}% · 記帳時優先依通路活動最高回饋自動試算
                          </p>
                        </div>

                        {activeHolding.catalogCardId && (
                          <button
                            type="button"
                            onClick={() => {
                              setDetailCardId(activeHolding.catalogCardId || null);
                              setActiveTab('DETAIL');
                            }}
                            className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs shrink-0"
                          >
                            <span>策展活動</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* 活動清單 (列表卡片) */}
                      {activeHoldingRules.length === 0 ? (
                        <div className="py-16 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-white/40 dark:bg-stone-850/40 space-y-3">
                          <Sparkles className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
                          <p className="text-xs text-stone-500 dark:text-stone-400">
                            此卡目前套用全通路常態基礎回饋 ({activeHolding.baseCashbackRate}%)
                          </p>
                          {activeHolding.catalogCardId && (
                            <button
                              type="button"
                              onClick={() => {
                                setDetailCardId(activeHolding.catalogCardId || null);
                                setActiveTab('DETAIL');
                              }}
                              className="text-xs text-[#9aa214] dark:text-[#E6F040] font-medium hover:underline"
                            >
                              前往卡片資料庫設定加碼活動規則 →
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {activeHoldingRules.map((rule) => {
                            const ruleRate = Number(rule.rate ?? rule.bonusRate ?? 0);
                            const channel = channels.find((ch) => ch.id === rule.channelId);
                            const tool = tools.find((t) => t.id === rule.paymentToolId);

                            return (
                              <motion.div
                                key={rule.id}
                                whileHover={{ y: -2 }}
                                className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-4 shadow-xs flex items-center justify-between gap-4 transition"
                              >
                                <div className="space-y-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate">
                                      {rule.campaignName || rule.name}
                                    </h4>
                                    {rule.monthlyCap ? (
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                                        上限 NT$ {rule.monthlyCap}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                        無上限
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                                    <span>
                                      通路：
                                      <strong className="font-medium text-stone-700 dark:text-stone-300">
                                        {channel?.name || '全通路一般消費'}
                                      </strong>
                                    </span>
                                    {tool && (
                                      <span>
                                        支付：
                                        <strong className="font-medium text-stone-700 dark:text-stone-300">
                                          {tool.name}
                                        </strong>
                                      </span>
                                    )}
                                    <span className="font-mono text-[11px]">
                                      {rule.startDate || '常態'} ~ {rule.endDate || '無期限'}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-baseline gap-0.5 px-3 py-1.5 rounded-xl bg-stone-900 text-[#E6F040] dark:bg-[#E6F040] dark:text-stone-900 font-mono font-extrabold text-base sm:text-lg shrink-0 shadow-xs">
                                  <span>+{ruleRate}%</span>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ========================================================
            視圖 2: 系統卡片資料庫 (CATALOG)
            ======================================================== */}
        {activeTab === 'CATALOG' && (
          <div className="space-y-6">
            {isLoading ? (
              <CardSkeletonGrid count={8} showBankBar={true} />
            ) : (
              <>
                {/* 搜尋與銀行多橫列篩選區 */}
                <div className="space-y-3 bg-white dark:bg-stone-850 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        placeholder="搜尋卡片名稱、發卡銀行..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      />
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
                      <button
                        type="button"
                        onClick={() => setShowAllBanks(!showAllBanks)}
                        className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1.5 text-stone-600 dark:text-stone-300 font-medium"
                      >
                        <span>{showAllBanks ? '收合常用銀行' : `展開全部銀行 (${banks.length} 家)`}</span>
                        {showAllBanks ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* 多橫列銀行篩選膠囊 (解決滾動太長問題) */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setBankFilter('ALL')}
                      className={`px-3 py-1 text-xs rounded-full transition font-medium ${
                        bankFilter === 'ALL'
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200/70 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      全部 ({catalog.length})
                    </button>
                    {displayedBanks.map((bank) => {
                      const count = catalog.filter(
                        (c) => c.bankId === bank.id || c.bankName === bank.shortName,
                      ).length;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setBankFilter(bank.id)}
                          className={`px-2.5 py-1 text-xs rounded-full transition flex items-center gap-1.5 ${
                            bankFilter === bank.id
                              ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold shadow-xs'
                              : 'bg-stone-100 hover:bg-stone-200/70 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          <BankLogo bank={bank} size="sm" />
                          <span>{bank.shortName}</span>
                          {count > 0 && <span className="opacity-60 text-[10px]">({count})</span>}
                        </button>
                      );
                    })}
                  </div>

                  {/* 活動設定狀態過濾膠囊與分頁控制 */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-stone-100 dark:border-stone-800 text-xs">
                    <div className="flex items-center gap-1.5 p-1 bg-stone-100/90 dark:bg-stone-800/90 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setCatalogActivityFilter('ALL')}
                        className={`px-3 py-1 rounded-lg font-medium transition ${
                          catalogActivityFilter === 'ALL'
                            ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                        }`}
                      >
                        全部卡片 ({catalogStats.total})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogActivityFilter('HAS_RULES')}
                        className={`px-3 py-1 rounded-lg font-medium transition flex items-center gap-1 ${
                          catalogActivityFilter === 'HAS_RULES'
                            ? 'bg-[#E6F040] text-stone-900 shadow-xs font-bold'
                            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>已設定活動 ({catalogStats.hasRules})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogActivityFilter('NO_RULES')}
                        className={`px-3 py-1 rounded-lg font-medium transition ${
                          catalogActivityFilter === 'NO_RULES'
                            ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                        }`}
                      >
                        未設定活動 ({catalogStats.noRules})
                      </button>
                    </div>

                    {/* 頂部快速分頁指示 */}
                    <div className="flex items-center gap-2 font-mono text-xs text-stone-500">
                      <span>
                        第 {currentCatalogPage} / {totalCatalogPages} 頁（符合 {filteredCatalog.length} 張）
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={currentCatalogPage <= 1}
                          onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                          className="p-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition"
                          title="上一頁"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={currentCatalogPage >= totalCatalogPages}
                          onClick={() => setCatalogPage((p) => Math.min(totalCatalogPages, p + 1))}
                          className="p-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition"
                          title="下一頁"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 卡片庫清單 (分頁呈現，零延遲高速渲染) */}
                {filteredCatalog.length === 0 ? (
                  <div className="py-16 text-center text-stone-500 dark:text-stone-400">
                    <p className="text-xs">沒有找到符合搜尋條件的卡片</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setBankFilter('ALL');
                        setCatalogActivityFilter('ALL');
                      }}
                      className="mt-2 text-xs text-[#b8c218] dark:text-[#E6F040] underline font-medium"
                    >
                      清除全部篩選條件
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {pagedCatalog.map((card) => {
                        const hasCustomImage = Boolean(card.imageUrl);
                        const isOwned = holdings.some(
                          (h) => h.catalogCardId === card.id || h.cardName === card.cardName,
                        );
                        const hasRules = Boolean(card.rules && card.rules.length > 0);
                        const rulesCount = card.rules ? card.rules.length : 0;
                        const topRule = card.rules?.[0];

                        return (
                          <div
                            key={card.id}
                            className={`group bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-3.5 shadow-xs hover:shadow-md transition space-y-2.5 flex flex-col justify-between ${
                              card.isDiscontinued ? 'opacity-85' : ''
                            }`}
                          >
                            {/* 迷你擬物卡面預覽 */}
                            <div
                              className={`w-full aspect-[1.586/1] rounded-xl p-3 relative flex flex-col justify-between overflow-hidden shadow-xs ${
                                hasCustomImage
                                  ? 'bg-stone-900'
                                  : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
                              }`}
                            >
                              {/* 自訂卡面背景圖 */}
                              {hasCustomImage && (
                                <>
                                  <img
                                    src={card.imageUrl}
                                    alt={card.cardName}
                                    className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-transform duration-300 group-hover:scale-105"
                                    loading="lazy"
                                  />
                                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                </>
                              )}
                              <div className="relative z-10 flex items-center justify-between pointer-events-none">
                                {/* 晶片裝飾 */}
                                <div className="w-6 h-4.5 rounded bg-gradient-to-tr from-amber-200 to-amber-400 border border-amber-500/30 opacity-80" />
                                <div className="flex items-center gap-1">
                                  {card.isDiscontinued && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[9px] font-bold shadow-xs">
                                      已停發
                                    </span>
                                  )}
                                  {hasRules ? (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#E6F040] text-stone-900 text-[9px] font-extrabold flex items-center gap-0.5 shadow-xs">
                                      <Sparkles className="w-2.5 h-2.5" />
                                      已設定活動
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded-full bg-black/60 text-stone-300 border border-stone-700/60 text-[9px] font-medium shadow-xs">
                                      未設定活動
                                    </span>
                                  )}
                                  {isOwned && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center gap-0.5 shadow-xs">
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                      已持有
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* 卡面下方：銀行 Logo、卡片名稱、活動設定狀態與動作列 */}
                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center gap-2">
                                <BankLogo bank={card.bank} bankName={card.bankName} size="sm" />
                                <span className="text-xs text-stone-500 dark:text-stone-400 font-medium truncate">
                                  {card.bankName}
                                </span>
                              </div>

                              <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate">
                                {card.cardName}
                              </h4>

                              <div className="flex items-center justify-between text-[11px] font-mono">
                                {hasRules ? (
                                  <>
                                    <span className="text-stone-700 dark:text-stone-300 font-semibold truncate flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#E6F040] shrink-0" />
                                      {topRule?.campaignName ? `${topRule.campaignName} ${topRule.rate}%` : `已設定活動`}
                                    </span>
                                    <span className="text-[#858e0a] dark:text-[#E6F040] font-bold shrink-0">{rulesCount} 檔活動</span>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-stone-400">尚未配置活動規則</span>
                                    <span className="text-stone-400 shrink-0">0 檔活動</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* 卡片動作列 (包含直接編修卡面與名稱) */}
                            <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800/80 text-[11px]">
                              <div className="flex items-center gap-1.5">
                                {/* 編輯卡面與名稱快捷按鈕 */}
                                <button
                                  type="button"
                                  onClick={(e) => handleOpenEditCatalog(card, e)}
                                  className="p-1 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                                  title="編輯卡片名稱與外觀"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                {/* 活動策展跳轉 */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDetailCardId(card.id);
                                    setActiveTab('DETAIL');
                                  }}
                                  className="font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition flex items-center gap-1"
                                >
                                  <span>活動 ({rulesCount})</span>
                                </button>
                              </div>

                              {/* 收納至卡夾按鈕 */}
                              <button
                                type="button"
                                onClick={() => {
                                  setHoldingCatalogId(card.id);
                                  setHoldingCycleDay(10);
                                  setShowAddHoldingModal(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-[11px] hover:opacity-90 transition flex items-center gap-1 shadow-xs"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{card.isDiscontinued ? '收納(停發)' : '收納'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 底部完整分頁列 */}
                    {totalCatalogPages > 1 && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 pb-2 border-t border-stone-200/80 dark:border-stone-800 text-xs">
                        <div className="text-stone-500 dark:text-stone-400 font-mono">
                          顯示第 {(currentCatalogPage - 1) * CATALOG_PAGE_SIZE + 1} - {Math.min(currentCatalogPage * CATALOG_PAGE_SIZE, filteredCatalog.length)} 筆，共 {filteredCatalog.length} 張卡片
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={currentCatalogPage <= 1}
                            onClick={() => {
                              setCatalogPage((p) => Math.max(1, p - 1));
                              window.scrollTo({ top: 120, behavior: 'smooth' });
                            }}
                            className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1 font-medium"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>上一頁</span>
                          </button>

                          {/* 智能頁碼按鈕 */}
                          <div className="flex items-center gap-1">
                            {Array.from({ length: totalCatalogPages }, (_, i) => i + 1)
                              .filter((p) => p === 1 || p === totalCatalogPages || Math.abs(p - currentCatalogPage) <= 2)
                              .map((p, idx, arr) => {
                                const prev = arr[idx - 1];
                                return (
                                  <React.Fragment key={p}>
                                    {prev && p - prev > 1 && (
                                      <span className="px-1 text-stone-400">…</span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCatalogPage(p);
                                        window.scrollTo({ top: 120, behavior: 'smooth' });
                                      }}
                                      className={`min-w-8 h-8 rounded-xl font-mono text-xs font-semibold transition ${
                                        currentCatalogPage === p
                                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 shadow-xs'
                                          : 'border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                                      }`}
                                    >
                                      {p}
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                          </div>

                          <button
                            type="button"
                            disabled={currentCatalogPage >= totalCatalogPages}
                            onClick={() => {
                              setCatalogPage((p) => Math.min(totalCatalogPages, p + 1));
                              window.scrollTo({ top: 120, behavior: 'smooth' });
                            }}
                            className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1 font-medium"
                          >
                            <span>下一頁</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* ========================================================
            視圖 3: 卡片詳情與活動策展 (DETAIL)
            ======================================================== */}
        {activeTab === 'DETAIL' && activeCard && (
          <div className="space-y-6">
            {/* 卡片外觀與基本設定卡 */}
            <div className="bg-white dark:bg-stone-850 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-center gap-6">
              <div
                className={`w-full md:w-64 aspect-[1.586/1] rounded-xl p-4 relative flex flex-col justify-between overflow-hidden shadow-md shrink-0 ${
                  activeCard.imageUrl
                    ? 'bg-stone-900'
                    : `bg-gradient-to-br ${activeCard.cardColor || 'from-stone-900 to-stone-700'}`
                }`}
              >
                {/* 自訂卡面背景圖 (撐滿卡格，平時原圖呈現，hover 時才上黑色半透明遮罩) */}
                {activeCard.imageUrl && (
                  <>
                    <img
                      src={activeCard.imageUrl}
                      alt={activeCard.cardName}
                      className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between">
                  <BankLogo bank={activeCard.bank} bankName={activeCard.bankName} size="sm" />
                  {activeCard.isDiscontinued && (
                    <span className="px-2 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[10px] font-bold shadow-xs">
                      已停發/下市
                    </span>
                  )}
                </div>
                <div className="relative z-10">
                  <h3 className="text-base font-bold text-white tracking-wide truncate">
                    {activeCard.cardName}
                  </h3>
                </div>
                <div className="relative z-10 text-[11px] text-stone-300 flex justify-between font-mono">
                  <span>{activeCard.bankName}</span>
                  <span>{activeCard.rules?.length || 0} 項生效活動</span>
                </div>
              </div>

              <div className="flex-1 space-y-3 w-full">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold">{activeCard.cardName}</h2>
                      {activeCard.isDiscontinued && (
                        <span className="px-2 py-0.5 rounded-md bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[11px] font-semibold border border-stone-300 dark:border-stone-700">
                          已下市
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      發卡機構：{activeCard.bankName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDiscontinued(activeCard.id, Boolean(activeCard.isDiscontinued))
                      }
                      className={`px-3 py-1.5 text-xs rounded-xl border transition flex items-center gap-1 font-medium ${
                        activeCard.isDiscontinued
                          ? 'border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 hover:bg-emerald-100'
                          : 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 bg-amber-50/50 hover:bg-amber-100'
                      }`}
                    >
                      <span>{activeCard.isDiscontinued ? '🔄 恢復上市' : '📦 標記下市'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditCatalog(activeCard, e)}
                      className="px-3 py-1.5 text-xs rounded-xl border border-stone-200/80 dark:border-stone-700/80 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1.5 font-medium"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>編輯卡片屬性</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/60 dark:border-stone-700/60">
                    <span className="text-stone-400 block mb-0.5">收錄活動數量</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200 font-mono">
                      {activeCard.rules?.length || 0} 筆規則
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/60 dark:border-stone-700/60">
                    <span className="text-stone-400 block mb-0.5">卡面外觀狀態</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200 truncate block">
                      {activeCard.imageUrl ? '自訂卡面圖片' : '色票漸層風格'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 活動策展專區 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#E6F040]" />
                    <span>回饋檔期與常態活動規則</span>
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    常態基礎回饋與指定通路加碼均作為活動規則管理，記帳時自動依最高回饋率進行試算。
                  </p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleOpenCreateRule}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增活動規則</span>
                </motion.button>
              </div>

              {/* 活動清單 */}
              {(!activeCard.rules || activeCard.rules.length === 0) ? (
                <div className="py-12 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30">
                  <p className="text-xs text-stone-500">目前尚無活動規則，請點擊上方按鈕建立。</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {activeCard.rules.map((rule) => {
                    const ruleRateNum = Number(rule.rate ?? rule.bonusRate ?? 0);
                    const channel = channels.find((ch) => ch.id === rule.channelId);
                    const tool = tools.find((t) => t.id === rule.paymentToolId);
                    const isBaseRegular = (rule.campaignName || rule.name || '').includes('一般');

                    return (
                      <div
                        key={rule.id}
                        className="p-4 rounded-2xl bg-white dark:bg-stone-850 border border-stone-200/80 dark:border-stone-800/80 shadow-xs flex flex-col justify-between gap-3 hover:border-stone-300 dark:hover:border-stone-700 transition"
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
                              <span className="text-xs text-stone-500 dark:text-stone-400 block mt-0.5 font-mono">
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
                            <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-mono">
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
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800/80 text-xs">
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
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
                  <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#E6F040]" />
                    <span>收納信用卡至我的卡夾</span>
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
                          handleOpenCreateWizard();
                        }}
                        className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline flex items-center gap-0.5 font-medium"
                      >
                        <span>庫中沒有這張卡？前往收錄</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <select
                      value={holdingCatalogId}
                      onChange={(e) => setHoldingCatalogId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      required
                    >
                      {catalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.bankName} - {c.cardName}
                          {c.isDiscontinued ? ' (已停發/下市)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 個人持卡資料 (AES-256 加密) */}
                  <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center tracking-widest text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">
                          個人帳單結帳日 (1-31)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={holdingCycleDay}
                          onChange={(e) => setHoldingCycleDay(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs font-mono hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200/80 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setShowAddHoldingModal(false)}
                      className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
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
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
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
                  <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center tracking-widest text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 font-mono text-center text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs font-mono hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-xs block text-stone-500 mb-1">備註 / 暱稱</label>
                        <input
                          type="text"
                          placeholder="如：網購主力卡"
                          value={holdingNote}
                          onChange={(e) => setHoldingNote(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800">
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
                        className="px-3.5 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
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
            MODAL 3: 步驟式收錄卡片嚮導 (Step Wizard: 選銀行 -> 選卡面 -> 填名稱)
            ======================================================== */}
        <AnimatePresence>
          {showCreateCatalogModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-xl bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-5"
              >
                {/* 嚮導頂部 Header 與步驟進度指示器 */}
                <div className="space-y-3 border-b border-stone-200/80 dark:border-stone-800 pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                        <Plus className="w-5 h-5 text-[#E6F040]" />
                        <span>收錄新卡片至資料庫</span>
                      </h3>
                      <p className="text-xs text-stone-400 dark:text-stone-500 mt-0.5">
                        步驟式引導建立公共卡片目錄，方便全體使用者一鍵收納
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCreateCatalogModal(false)}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 步驟指示器 (1: 選銀行 -> 2: 選卡面 -> 3: 填名稱) */}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setWizardStep(1)}
                      className={`flex items-center gap-1.5 transition ${
                        wizardStep === 1
                          ? 'font-bold text-stone-900 dark:text-white'
                          : 'text-stone-400'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                        wizardStep === 1
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                          : wizardStep > 1
                          ? 'bg-emerald-500 text-white'
                          : 'bg-stone-200 dark:bg-stone-700'
                      }`}>
                        {wizardStep > 1 ? '✓' : '1'}
                      </span>
                      <span>選擇銀行</span>
                    </button>

                    <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

                    <button
                      type="button"
                      onClick={() => catalogBankId && setWizardStep(2)}
                      className={`flex items-center gap-1.5 transition ${
                        wizardStep === 2
                          ? 'font-bold text-stone-900 dark:text-white'
                          : 'text-stone-400'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                        wizardStep === 2
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                          : wizardStep > 2
                          ? 'bg-emerald-500 text-white'
                          : 'bg-stone-200 dark:bg-stone-700'
                      }`}>
                        {wizardStep > 2 ? '✓' : '2'}
                      </span>
                      <span>卡面外觀</span>
                    </button>

                    <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

                    <button
                      type="button"
                      onClick={() => catalogBankId && setWizardStep(3)}
                      className={`flex items-center gap-1.5 transition ${
                        wizardStep === 3
                          ? 'font-bold text-stone-900 dark:text-white'
                          : 'text-stone-400'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                        wizardStep === 3
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                          : 'bg-stone-200 dark:bg-stone-700'
                      }`}>
                        3
                      </span>
                      <span>卡片名稱</span>
                    </button>
                  </div>
                </div>

                {/* ===== 步驟 1: 大面積多 Logo 銀行清單 (支援即時篩選) ===== */}
                {wizardStep === 1 && (
                  <div className="space-y-3.5">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        placeholder="搜尋銀行名稱或機構代碼 (如：國泰、812、013)..."
                        value={wizardBankSearch}
                        onChange={(e) => setWizardBankSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        autoFocus
                      />
                    </div>

                    <div className="text-[11px] text-stone-500 flex justify-between items-center px-0.5">
                      <span>共找到 {wizardFilteredBanks.length} 家機構</span>
                      <span>點選銀行自動進入下一步</span>
                    </div>

                    {/* 大面積多 Logo 清單格狀排版 */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto p-1 scrollbar-thin">
                      {wizardFilteredBanks.map((b) => {
                        const isSelected = catalogBankId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setCatalogBankId(b.id);
                              setCatalogBankName(b.shortName || b.name);
                              setWizardStep(2);
                            }}
                            className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-2 relative ${
                              isSelected
                                ? 'border-[#E6F040] bg-[#E6F040]/10 dark:bg-[#E6F040]/15 ring-2 ring-[#E6F040]'
                                : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-800/60'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <BankLogo bank={b} size="sm" />
                              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-700 text-stone-500 dark:text-stone-300">
                                {b.code}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block truncate">
                                {b.shortName}
                              </span>
                              <span className="text-[10px] text-stone-400 truncate block">
                                {b.name}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ===== 步驟 2: 設定卡面外觀 (色票 vs 圖片上傳 / 貼網址) ===== */}
                {wizardStep === 2 && (
                  <div className="space-y-4">
                    {/* 即時小巧卡面預覽 */}
                    <div className="flex items-center justify-center p-3 bg-stone-50 dark:bg-stone-900/40 rounded-2xl border border-stone-200/60 dark:border-stone-800/60">
                      <div
                        className={`w-56 aspect-[1.586/1] rounded-xl p-3.5 relative flex flex-col justify-between overflow-hidden shadow-md transition-all ${
                          catalogImageUrl
                            ? 'bg-stone-900'
                            : `bg-gradient-to-br ${catalogColor}`
                        }`}
                      >
                        {catalogImageUrl && (
                          <>
                            <img
                              src={catalogImageUrl}
                              alt="預覽"
                              className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
                            />
                            <div className="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 transition-opacity duration-300" />
                          </>
                        )}
                        <div className="relative z-10 flex items-center justify-between">
                          <BankLogo bank={currentWizardBank} bankName={catalogBankName} size="sm" />
                        </div>
                        <div className="relative z-10">
                          <h4 className="text-sm font-bold text-white tracking-wide truncate">
                            {catalogName || '卡片外觀預覽'}
                          </h4>
                          <span className="text-[10px] text-stone-300 font-mono">
                            {catalogBankName || '發卡機構'}
                          </span>
                        </div>
                        <div className="relative z-10 flex justify-end">
                          <div className="w-5 h-4 rounded bg-amber-300/80 border border-amber-500/40" />
                        </div>
                      </div>
                    </div>

                    {/* 外觀切換控制 */}
                    <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-stone-700 dark:text-stone-300">
                          卡面外觀自訂方式
                        </span>
                        <div className="flex items-center gap-1 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setCatalogImageType('NONE');
                              setCatalogImageUrl('');
                            }}
                            className={`px-2.5 py-1 rounded-lg transition ${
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
                            className={`px-2.5 py-1 rounded-lg transition ${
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
                            className={`px-2.5 py-1 rounded-lg transition ${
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
                              className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 ${
                                catalogColor === g.class && !catalogImageUrl
                                  ? 'border-[#E6F040] ring-2 ring-[#E6F040]/30'
                                  : 'border-stone-200 dark:border-stone-700'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full bg-gradient-to-tr ${g.class}`} />
                              <span className="text-[11px] truncate font-medium">{g.label}</span>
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
                              <span>已上傳圖檔</span>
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
                            <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                            <input
                              type="url"
                              placeholder="貼上卡面圖片網址 (https://...)"
                              value={catalogImageUrl}
                              onChange={(e) => setCatalogImageUrl(e.target.value)}
                              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>上一步：更換銀行</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWizardStep(3)}
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs"
                      >
                        <span>下一步：填寫名稱</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ===== 步驟 3: 填寫卡片名稱與基礎回饋 (無預設結帳日) ===== */}
                {wizardStep === 3 && (
                  <form onSubmit={handleCreateCatalog} className="space-y-4">
                    {/* 已選銀行摘要 */}
                    <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <BankLogo bank={currentWizardBank} size="sm" />
                        <div>
                          <span className="text-xs font-bold block">{catalogBankName}</span>
                          <span className="text-[10px] text-stone-400">機構代碼 {currentWizardBank?.code}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline"
                      >
                        更改銀行
                      </button>
                    </div>

                    {/* 卡片名稱 */}
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300 text-xs">
                        卡片名稱 *
                      </label>
                      <input
                        type="text"
                        placeholder="例如：CUBE 卡、Unicard、@GoGo 悠遊御璽卡"
                        value={catalogName}
                        onChange={(e) => setCatalogName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        autoFocus
                        required
                      />
                    </div>

                    {/* 常態一般消費基礎回饋 */}
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300 text-xs">
                        常態一般消費基礎回饋率 (%)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={catalogBaseRate}
                        onChange={(e) => setCatalogBaseRate(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      />
                      <p className="text-[11px] text-stone-400">
                        系統將自動為此卡片建立一筆「全通路常態一般消費」活動規則，日後隨時可在活動策展增刪。
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-stone-200/80 dark:border-stone-800">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>上一步：調整卡面</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCreateCatalogModal(false)}
                          className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting || !catalogName.trim()}
                          className="px-5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs flex items-center gap-1"
                        >
                          {isSubmitting ? '正在收錄...' : '確認完成收錄'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================
            MODAL 4: 新增/編輯活動規則
            ======================================================== */}
        <AnimatePresence>
          {showRuleModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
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
                  <div className="space-y-1.5">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      活動名稱
                    </label>
                    <input
                      type="text"
                      placeholder="例如：全通路常態一般消費、指定串流影音加碼"
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      required
                    />
                  </div>

                  {/* 回饋率與上限 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        回饋百分比 (%)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={ruleRate}
                        onChange={(e) => setRuleRate(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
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
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                        />
                      ) : (
                        <div className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-stone-400 text-center font-mono text-xs">
                          無上限
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 通路與支付工具指定 */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        限定指定通路 (可選)
                      </label>
                      <select
                        value={ruleChannelId}
                        onChange={(e) => setRuleChannelId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      >
                        <option value="">全通路適用</option>
                        {channels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        限定支付工具 (可選)
                      </label>
                      <select
                        value={ruleToolId}
                        onChange={(e) => setRuleToolId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        開始日期
                      </label>
                      <input
                        type="date"
                        value={ruleStartDate}
                        onChange={(e) => setRuleStartDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold block text-stone-700 dark:text-stone-300">
                        結束日期
                      </label>
                      <input
                        type="date"
                        value={ruleEndDate}
                        onChange={(e) => setRuleEndDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200/80 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setShowRuleModal(false)}
                      className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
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
            MODAL 5: 編輯卡片庫產品屬性 (直接修改名稱/外觀，移除結帳日)
            ======================================================== */}
        <AnimatePresence>
          {showEditCatalogModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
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
                  {/* 發卡機構 */}
                  <div className="space-y-1.5">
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    >
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.name} ({b.shortName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 卡片名稱 */}
                  <div className="space-y-1.5">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      卡片名稱
                    </label>
                    <input
                      type="text"
                      value={catalogName}
                      onChange={(e) => setCatalogName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      required
                    />
                  </div>

                  {/* 基礎回饋率 */}
                  <div className="space-y-1.5">
                    <label className="font-semibold block text-stone-700 dark:text-stone-300">
                      常態一般消費基礎回饋 (%)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={catalogBaseRate}
                      onChange={(e) => setCatalogBaseRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    />
                  </div>

                  {/* 卡面外觀設定 */}
                  <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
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
                          <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                          <input
                            type="url"
                            placeholder="貼上卡面圖片網址 (https://...)"
                            value={catalogImageUrl}
                            onChange={(e) => setCatalogImageUrl(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                            className="w-16 h-10 object-cover rounded-md border border-stone-200 dark:border-stone-700"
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

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-stone-200/80 dark:border-stone-800">
                    {/* 左側：卡片生命週期管理 (下市停發 vs 永久刪除) */}
                    <div className="flex items-center gap-2">
                      {(() => {
                        const currentEditingCard = [...catalog, ...holdings].find(
                          (c) => c.id === detailCardId,
                        );
                        const isCardDiscontinued = Boolean(currentEditingCard?.isDiscontinued);
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              detailCardId &&
                              handleToggleDiscontinued(detailCardId, isCardDiscontinued)
                            }
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-xl border transition flex items-center gap-1.5 ${
                              isCardDiscontinued
                                ? 'border-emerald-300 dark:border-emerald-700/80 text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30 hover:bg-emerald-100'
                                : 'border-amber-300 dark:border-amber-700/80 text-amber-700 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-950/30 hover:bg-amber-100'
                            }`}
                            title={
                              isCardDiscontinued
                                ? '恢復卡片上市流通'
                                : '下市後已持卡用戶不受影響，新用戶無法再從卡片庫收錄'
                            }
                          >
                            <span>{isCardDiscontinued ? '🔄 恢復上市' : '📦 標記下市 (停發)'}</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => handleDeleteCatalog()}
                        className="px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition flex items-center gap-1"
                        title="自資料庫永久刪除此卡，並連帶清除所有使用者的對應持卡"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>永久刪除</span>
                      </button>
                    </div>

                    {/* 右側：表單儲存與取消 */}
                    <div className="flex items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowEditCatalogModal(false)}
                        className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
                      >
                        {isSubmitting ? '儲存中...' : '儲存產品設定'}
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
