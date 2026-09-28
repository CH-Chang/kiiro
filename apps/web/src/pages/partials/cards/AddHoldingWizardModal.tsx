import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  Search,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import { api, Card, Bank } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';

interface AddHoldingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (cardName: string) => void;
  banks: Bank[];
  catalog: Card[];
  initialStep?: 1 | 2 | 3;
  initialSelectedBankId?: string;
  initialCatalogId?: string;
  onOpenCreateCatalog?: () => void;
}

export const AddHoldingWizardModal: React.FC<AddHoldingWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  banks,
  catalog,
  initialStep = 1,
  initialSelectedBankId = '',
  initialCatalogId = '',
  onOpenCreateCatalog,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [bankSearch, setBankSearch] = useState('');
  const [cardSearch, setCardSearch] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(initialSelectedBankId);
  const [catalogId, setCatalogId] = useState(initialCatalogId);

  // 表單資料
  const [cycleDay, setCycleDay] = useState(10);
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 同步初值
  useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setSelectedBankId(initialSelectedBankId || (banks.length > 0 ? banks[0].id : ''));
      setCatalogId(initialCatalogId);
      setCycleDay(10);
      setLast4('');
      setExpiry('');
      setNote('');
      setBankSearch('');
      setCardSearch('');
      setErrorMsg(null);
    }
  }, [isOpen, initialStep, initialSelectedBankId, initialCatalogId, banks]);

  // 步驟 1: 銀行篩選
  const filteredBanks = useMemo(() => {
    if (!bankSearch.trim()) return banks;
    const q = bankSearch.trim().toLowerCase();
    return banks.filter(
      (b) =>
        b.code.includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q),
    );
  }, [banks, bankSearch]);

  const selectedBank = useMemo(() => {
    return banks.find((b) => b.id === selectedBankId) || null;
  }, [banks, selectedBankId]);

  // 步驟 2: 卡片清單 (Grid 呈現)
  const availableCards = useMemo(() => {
    if (!selectedBankId) return [];
    return catalog.filter((card) => {
      const matchBank =
        card.bankId === selectedBankId ||
        card.bank?.id === selectedBankId ||
        (selectedBank &&
          (card.bankName === selectedBank.shortName || card.bankName === selectedBank.name));
      if (!matchBank) return false;
      if (cardSearch.trim()) {
        const q = cardSearch.trim().toLowerCase();
        return card.cardName.toLowerCase().includes(q);
      }
      return true;
    });
  }, [catalog, selectedBankId, selectedBank, cardSearch]);

  const selectedCard = useMemo(() => {
    return catalog.find((c) => c.id === catalogId) || null;
  }, [catalog, catalogId]);

  // 提交收納持卡
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catalogId) {
      setErrorMsg('請選擇要收納的卡片');
      return;
    }
    const target = catalog.find((c) => c.id === catalogId);
    if (!target) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await api.createCard('default-user', {
        catalogCardId: target.id,
        bankId: target.bankId,
        bankName: target.bankName,
        cardName: target.cardName,
        billingCycleDay: cycleDay,
        cardColor: target.cardColor,
        imageUrl: target.imageUrl,
        cardLastFour: last4.trim(),
        expiryDate: expiry.trim(),
        note: note.trim(),
      });
      onSuccess(target.cardName);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '收納卡片失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-2xl bg-white dark:bg-stone-850 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-5"
        >
          {/* 頂部 Header 與步驟進度指示 */}
          <div className="space-y-3 border-b border-stone-200/80 dark:border-stone-800 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#E6F040]" />
                  <span>收納信用卡至我的卡夾</span>
                </h3>
                <p className="text-xs text-stone-400 dark:text-stone-500 mt-0.5">
                  步驟式引導：挑選銀行與卡面，設定專屬結帳日與帳戶資訊
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 步驟進度條 */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`flex items-center gap-1.5 transition ${
                  step === 1 ? 'font-bold text-stone-900 dark:text-white' : 'text-stone-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                    step === 1
                      ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                      : step > 1
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 dark:bg-stone-700'
                  }`}
                >
                  {step > 1 ? '✓' : '1'}
                </span>
                <span>選擇發卡銀行</span>
              </button>

              <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

              <button
                type="button"
                onClick={() => selectedBankId && setStep(2)}
                className={`flex items-center gap-1.5 transition ${
                  step === 2 ? 'font-bold text-stone-900 dark:text-white' : 'text-stone-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                    step === 2
                      ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                      : step > 2
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 dark:bg-stone-700'
                  }`}
                >
                  {step > 2 ? '✓' : '2'}
                </span>
                <span>挑選卡片產品</span>
              </button>

              <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

              <button
                type="button"
                onClick={() => catalogId && setStep(3)}
                className={`flex items-center gap-1.5 transition ${
                  step === 3 ? 'font-bold text-stone-900 dark:text-white' : 'text-stone-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
                    step === 3
                      ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900'
                      : 'bg-stone-200 dark:bg-stone-700'
                  }`}
                >
                  3
                </span>
                <span>填寫持卡資料</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          {/* ===== 步驟 1: 選擇發卡銀行 ===== */}
          {step === 1 && (
            <div className="space-y-3.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜尋銀行名稱、機構代碼 (如：國泰、812、玉山、004)..."
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  autoFocus
                />
              </div>

              <div className="text-[11px] text-stone-500 flex justify-between items-center px-0.5">
                <span>共找到 {filteredBanks.length} 家機構</span>
                <span>點選銀行自動進入卡片清單</span>
              </div>

              {/* 大面積多 Logo 清單格狀排版 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[350px] overflow-y-auto p-1 scrollbar-thin">
                {filteredBanks.map((b) => {
                  const isSelected = selectedBankId === b.id;
                  const cardCount = catalog.filter(
                    (c) => c.bankId === b.id || c.bankName === b.shortName,
                  ).length;

                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(b.id);
                        setCardSearch('');
                        setStep(2);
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
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block truncate">
                            {b.shortName}
                          </span>
                          <span className="text-[10px] font-mono text-stone-400">
                            {cardCount} 張
                          </span>
                        </div>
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

          {/* ===== 步驟 2: 挑選卡片產品 (卡片 Grid 網格呈現) ===== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* 已選銀行摘要與切換 */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/60">
                <div className="flex items-center gap-2.5">
                  <BankLogo bank={selectedBank} size="sm" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                        {selectedBank?.shortName || selectedBank?.name}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono">
                        ({availableCards.length} 款卡片)
                      </span>
                    </div>
                    <span className="text-[10px] text-stone-400">
                      機構代碼：{selectedBank?.code}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline self-start sm:self-auto font-medium"
                >
                  更換銀行
                </button>
              </div>

              {/* 卡片搜尋 */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜尋該行卡片名稱 (例如：CUBE、幣倍、鈦金...)"
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  autoFocus
                />
              </div>

              {/* 卡片 Grid */}
              {availableCards.length === 0 ? (
                <div className="py-12 text-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/40 dark:bg-stone-900/30 space-y-2">
                  <p className="text-xs text-stone-500">該銀行在卡片庫中目前查無符合的卡片產品</p>
                  {onOpenCreateCatalog && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateCatalog();
                      }}
                      className="text-xs text-[#9aa214] dark:text-[#E6F040] font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>收錄此銀行的新卡片至資料庫</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[350px] overflow-y-auto p-1 scrollbar-thin">
                  {availableCards.map((card) => {
                    const isSelected = catalogId === card.id;
                    const hasRules = Boolean(card.rules && card.rules.length > 0);

                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          setCatalogId(card.id);
                          setStep(3);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between gap-2 group relative ${
                          isSelected
                            ? 'border-[#E6F040] bg-[#E6F040]/10 dark:bg-[#E6F040]/15 ring-2 ring-[#E6F040]'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-850'
                        } ${card.isDiscontinued ? 'opacity-85' : ''}`}
                      >
                        {/* 迷你擬物卡面 */}
                        <div
                          className={`w-full aspect-[1.586/1] rounded-lg p-2 relative flex flex-col justify-between overflow-hidden shadow-xs ${
                            card.imageUrl
                              ? 'bg-stone-900'
                              : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
                          }`}
                        >
                          {card.imageUrl && (
                            <>
                              <img
                                src={card.imageUrl}
                                alt={card.cardName}
                                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
                              />
                              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            </>
                          )}
                          <div className="relative z-10 flex items-center justify-between">
                            <BankLogo bank={card.bank} bankName={card.bankName} size="sm" />
                            {card.isDiscontinued && (
                              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-stone-900/90 text-stone-300 border border-stone-600/70">
                                停發
                              </span>
                            )}
                          </div>
                          <div className="relative z-10">
                            <span className="text-[10px] font-semibold text-white truncate block">
                              {card.cardName}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 w-full min-w-0">
                          <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block truncate">
                            {card.cardName}
                          </span>
                          <div className="flex items-center justify-between text-[10px] text-stone-400">
                            <span>{card.bankName}</span>
                            {hasRules ? (
                              <span className="text-stone-700 dark:text-[#E6F040] font-semibold">
                                {card.rules?.length} 檔活動
                              </span>
                            ) : (
                              <span className="text-stone-400">未設活動</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800 text-xs">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>上一步：更換銀行</span>
                </button>

                {onOpenCreateCatalog && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateCatalog();
                    }}
                    className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>庫中沒有這張卡？前往收錄</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ===== 步驟 3: 填寫持卡資料 ===== */}
          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              {/* 卡片摘要 */}
              {selectedCard && (
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-14 aspect-[1.586/1] rounded-lg relative overflow-hidden shadow-xs shrink-0 ${
                        selectedCard.imageUrl
                          ? 'bg-stone-900'
                          : `bg-gradient-to-br ${selectedCard.cardColor || 'from-stone-900 to-stone-700'}`
                      }`}
                    >
                      {selectedCard.imageUrl && (
                        <img
                          src={selectedCard.imageUrl}
                          alt={selectedCard.cardName}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block truncate">
                        {selectedCard.cardName}
                      </span>
                      <span className="text-[10px] text-stone-400 block truncate">
                        發卡銀行：{selectedCard.bankName}
                        {selectedCard.isDiscontinued ? ' · 已停發/下市' : ''}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline font-medium shrink-0 ml-2"
                  >
                    更換卡片
                  </button>
                </div>
              )}

              {/* 個人持卡資料 */}
              <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
                <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                  <span>個人持卡資料（AES-256 敏感資料加密存儲）</span>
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
                      value={last4}
                      onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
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
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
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
                      value={cycleDay}
                      onChange={(e) => setCycleDay(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs font-mono hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs block text-stone-500 mb-1">
                      自訂備註 / 暱稱
                    </label>
                    <input
                      type="text"
                      placeholder="如：加油主力卡、生活繳費卡"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>上一步：更換卡片</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !catalogId}
                    className="px-5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs flex items-center gap-1"
                  >
                    {isSubmitting ? '正在加入...' : '確認加入卡夾'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
