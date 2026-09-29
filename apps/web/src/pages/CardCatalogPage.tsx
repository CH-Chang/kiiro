import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  X,
  CreditCard,
  ArrowLeft,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from '@tanstack/react-router';
import {
  api,
  Card,
  Bank,
  CashbackRule,
  Channel,
  PaymentTool,
} from '../services/api.js';
import { APP_VERSION } from '../version.js';
import {
  CatalogWizardModal,
  RuleModal,
} from './partials/cards/index.js';
import {
  CatalogSkeleton,
  CatalogFilterBar,
  CatalogCardGrid,
  CatalogPagination,
  CatalogDetailView,
} from './partials/catalog/index.js';
import { HoldingModal } from './partials/holdings/index.js';

export const CardCatalogPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [catalog, setCatalog] = useState<Card[]>([]);
  const [holdings, setHoldings] = useState<Card[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeView, setActiveView] = useState<'CATALOG' | 'DETAIL'>('CATALOG');
  const [detailCardId, setDetailCardId] = useState<string | null>(null);

  const [bankFilter, setBankFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllBanks, setShowAllBanks] = useState(false);
  const [catalogActivityFilter, setCatalogActivityFilter] = useState<'ALL' | 'HAS_RULES' | 'NO_RULES'>('ALL');
  const [catalogPage, setCatalogPage] = useState(1);
  const CATALOG_PAGE_SIZE = 24;

  const [showAddHoldingModal, setShowAddHoldingModal] = useState(false);
  const [addHoldingInitialBankId, setAddHoldingInitialBankId] = useState('');
  const [addHoldingInitialCatalogId, setAddHoldingInitialCatalogId] = useState('');

  const [showCatalogWizardModal, setShowCatalogWizardModal] = useState(false);
  const [catalogWizardMode, setCatalogWizardMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [catalogWizardTargetCard, setCatalogWizardTargetCard] = useState<Card | null>(null);

  const [showRuleModal, setShowRuleModal] = useState(false);
  const [ruleModalMode, setRuleModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [targetRule, setTargetRule] = useState<CashbackRule | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [catalogData, holdingsData, banksData, channelsData, toolsData] = await Promise.all([
        api.getCardCatalog(),
        api.getCards(),
        api.getBanks(),
        api.getChannels(),
        api.getPaymentTools(),
      ]);
      setCatalog(catalogData);
      setHoldings(holdingsData);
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

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const cardIdFromUrl = searchParams.get('cardId');
    if (cardIdFromUrl) {
      setDetailCardId(cardIdFromUrl);
      setActiveView('DETAIL');
    }
  }, [location.search]);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const activeCard =
    (detailCardId && [...catalog, ...holdings].find((c) => c.id === detailCardId)) || null;

  const handleOpenCreateCatalogWizard = () => {
    setCatalogWizardMode('CREATE');
    setCatalogWizardTargetCard(null);
    setShowCatalogWizardModal(true);
  };

  const handleOpenEditCatalogWizard = (card: Card, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCatalogWizardMode('EDIT');
    setCatalogWizardTargetCard(card);
    setShowCatalogWizardModal(true);
  };

  const handleQuickAddHolding = (card: Card) => {
    setAddHoldingInitialBankId(card.bankId || '');
    setAddHoldingInitialCatalogId(card.id);
    setShowAddHoldingModal(true);
  };

  const handleToggleDiscontinued = async (cardId: string, currentDiscontinued: boolean) => {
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
      setShowCatalogWizardModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '更新下市狀態失敗');
    }
  };

  const handleDeleteCatalog = async (targetId?: string) => {
    const idToDelete = targetId || detailCardId;
    if (!idToDelete) return;
    const targetCard = [...catalog, ...holdings].find((c) => c.id === idToDelete);
    const cardTitle = targetCard?.cardName || '此卡片';

    const confirmed = window.confirm(
      `【永久刪除警告】\n確定要永久刪除「${cardTitle}」嗎？\n\n⚠️ 注意：此操作將同時刪除所有使用者的對應持卡紀錄與關聯活動規則！\n若只想停止新用戶申請，建議使用「標記下市」。`,
    );
    if (!confirmed) return;

    try {
      await api.deleteCatalogCard(idToDelete);
      showFeedback('success', `卡片「${cardTitle}」及其所有關聯持卡已徹底自資料庫刪除`);
      setShowCatalogWizardModal(false);
      if (detailCardId === idToDelete) {
        setDetailCardId(null);
        setActiveView('CATALOG');
      }
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || '刪除失敗');
    }
  };

  const handleOpenCreateRule = () => {
    setRuleModalMode('CREATE');
    setTargetRule(null);
    setShowRuleModal(true);
  };

  const handleOpenEditRule = (rule: CashbackRule) => {
    setRuleModalMode('EDIT');
    setTargetRule(rule);
    setShowRuleModal(true);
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

  useEffect(() => {
    setCatalogPage(1);
  }, [searchQuery, bankFilter, catalogActivityFilter]);

  const totalCatalogPages = Math.max(1, Math.ceil(filteredCatalog.length / CATALOG_PAGE_SIZE));
  const currentCatalogPage = Math.min(catalogPage, totalCatalogPages);

  const pagedCatalog = useMemo(() => {
    const start = (currentCatalogPage - 1) * CATALOG_PAGE_SIZE;
    return filteredCatalog.slice(start, start + CATALOG_PAGE_SIZE);
  }, [filteredCatalog, currentCatalogPage, CATALOG_PAGE_SIZE]);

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
          章節 03 / 06
        </span>
        <div className="w-[1px] h-12 bg-gradient-to-b from-stone-300 to-transparent dark:from-stone-700" />
        <span className="text-xs font-normal tracking-[0.42em] text-stone-400/80 dark:text-stone-500/80 [writing-mode:vertical-rl]">
          產品資料庫 · 權益策展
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
                  Card Catalog & Rewards
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E6F040]/25 text-stone-800 dark:text-[#E6F040] border border-[#E6F040]/40 font-medium">
                  {APP_VERSION}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-normal tracking-tight text-stone-900 dark:text-white">
                {activeView === 'CATALOG' ? '卡片資料庫' : '卡片權益策展'}
              </h1>
              <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
                {activeView === 'CATALOG'
                  ? '收錄各大發卡銀行產品，管理全通路常態基礎回饋與指定檔期活動'
                  : '維護卡片外觀設定、一般消費常態活動與各檔期加碼規則'}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {activeView === 'CATALOG' ? (
                <>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate({ to: '/cards' })}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
                  >
                    <CreditCard className="w-3.5 h-3.5 stroke-[2]" />
                    <span>前往我的卡夾</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleOpenCreateCatalogWizard}
                    className="px-4 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium tracking-wide flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>收錄新卡片</span>
                  </motion.button>
                </>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setActiveView('CATALOG');
                    setDetailCardId(null);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-medium tracking-wide flex items-center gap-2 transition-colors border border-stone-200/70 dark:border-stone-700/60"
                >
                  <ArrowLeft className="w-3.5 h-3.5 stroke-[2]" />
                  <span>返回卡片資料庫</span>
                </motion.button>
              )}
            </div>
          </div>

          <div className="md:hidden flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-stone-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {activeView === 'CATALOG' ? '卡片資料庫' : '活動策展'}
              </span>
              <span className="text-[11px] font-mono text-stone-400 px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800">
                {catalog.length} 種
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeView === 'CATALOG' ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate({ to: '/cards' })}
                    className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                    title="前往我的卡夾"
                  >
                    <CreditCard className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateCatalogWizard}
                    className="px-2.5 py-1 rounded-full bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 text-xs font-medium flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>收錄</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('CATALOG');
                    setDetailCardId(null);
                  }}
                  className="p-1.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                  title="返回資料庫"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {activeView === 'CATALOG' && (
          <div className="space-y-6">
            {isLoading ? (
              <CatalogSkeleton count={8} showBankBar={true} />
            ) : (
              <>
                <CatalogFilterBar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  bankFilter={bankFilter}
                  onBankFilterChange={setBankFilter}
                  banks={banks}
                  showAllBanks={showAllBanks}
                  onToggleShowAllBanks={() => setShowAllBanks(!showAllBanks)}
                  catalogActivityFilter={catalogActivityFilter}
                  onActivityFilterChange={setCatalogActivityFilter}
                  catalogCount={catalog.length}
                  catalogStats={catalogStats}
                  currentPage={currentCatalogPage}
                  totalPages={totalCatalogPages}
                  totalFiltered={filteredCatalog.length}
                  onPrevPage={() => setCatalogPage((p) => Math.max(1, p - 1))}
                  onNextPage={() => setCatalogPage((p) => Math.min(totalCatalogPages, p + 1))}
                  getBankCardCount={(bankId, shortName) =>
                    catalog.filter((c) => c.bankId === bankId || c.bankName === shortName).length
                  }
                />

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
                    <CatalogCardGrid
                      cards={pagedCatalog}
                      holdings={holdings}
                      onOpenEditCatalogWizard={handleOpenEditCatalogWizard}
                      onSelectDetailCard={(cardId) => {
                        setDetailCardId(cardId);
                        setActiveView('DETAIL');
                      }}
                      onQuickAddHolding={handleQuickAddHolding}
                    />

                    <CatalogPagination
                      currentPage={currentCatalogPage}
                      totalPages={totalCatalogPages}
                      totalFiltered={filteredCatalog.length}
                      pageSize={CATALOG_PAGE_SIZE}
                      onPageChange={(page) => setCatalogPage(page)}
                    />
                  </>
                )}
              </>
            )}
          </div>
        )}

        {activeView === 'DETAIL' && activeCard && (
          <CatalogDetailView
            card={activeCard}
            channels={channels}
            tools={tools}
            onToggleDiscontinued={handleToggleDiscontinued}
            onOpenEditCatalogWizard={handleOpenEditCatalogWizard}
            onDeleteCatalog={handleDeleteCatalog}
            onOpenCreateRule={handleOpenCreateRule}
            onOpenEditRule={handleOpenEditRule}
            onDeleteRule={handleDeleteRule}
          />
        )}

        <CatalogWizardModal
          isOpen={showCatalogWizardModal}
          mode={catalogWizardMode}
          targetCard={catalogWizardTargetCard}
          banks={banks}
          onClose={() => {
            setShowCatalogWizardModal(false);
            setCatalogWizardTargetCard(null);
          }}
          onSuccess={async (msg, updatedCard) => {
            showFeedback('success', msg);
            setShowCatalogWizardModal(false);
            setCatalogWizardTargetCard(null);
            if (updatedCard && catalogWizardTargetCard) {
              setCatalog((prev) =>
                prev.map((c) => (c.id === catalogWizardTargetCard.id ? { ...c, ...updatedCard } : c)),
              );
            }
            await loadData();
          }}
        />

        <RuleModal
          isOpen={showRuleModal}
          mode={ruleModalMode}
          cardId={detailCardId || ''}
          targetRule={targetRule}
          channels={channels}
          tools={tools}
          onClose={() => {
            setShowRuleModal(false);
            setTargetRule(null);
          }}
          onSuccess={async (msg) => {
            showFeedback('success', msg);
            setShowRuleModal(false);
            setTargetRule(null);
            await loadData();
          }}
        />

        <HoldingModal
          isOpen={showAddHoldingModal}
          mode="CREATE"
          onClose={() => setShowAddHoldingModal(false)}
          onSuccess={async (cardName) => {
            showFeedback('success', `成功將「${cardName}」收納進我的卡夾`);
            setShowAddHoldingModal(false);
            await loadData();
          }}
          banks={banks}
          catalog={catalog}
          initialStep={3}
          initialSelectedBankId={addHoldingInitialBankId}
          initialCatalogId={addHoldingInitialCatalogId}
          onOpenCreateCatalog={() => {
            setShowAddHoldingModal(false);
            handleOpenCreateCatalogWizard();
          }}
        />
      </div>
    </div>
  );
};
