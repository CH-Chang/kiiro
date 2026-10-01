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
  Trash2,
  X,
} from 'lucide-react';
import { api, Card, Bank, getCurrentUserId } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';
import { CardImage } from '../../../components/CardImage.js';

export interface HoldingModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  holding?: Card | null;
  banks?: Bank[];
  catalog?: Card[];
  initialStep?: 1 | 2 | 3;
  initialSelectedBankId?: string;
  initialCatalogId?: string;
  onClose: () => void;
  onSuccess: (cardNameOrMessage: string) => void;
  onDelete?: (holdingId: string) => void;
  onOpenCreateCatalog?: () => void;
}

export const HoldingModal: React.FC<HoldingModalProps> = ({
  isOpen,
  mode,
  holding,
  banks = [],
  catalog = [],
  initialStep = 1,
  initialSelectedBankId = '',
  initialCatalogId = '',
  onClose,
  onSuccess,
  onDelete,
  onOpenCreateCatalog,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [bankSearch, setBankSearch] = useState('');
  const [cardSearch, setCardSearch] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(initialSelectedBankId);
  const [catalogId, setCatalogId] = useState(initialCatalogId);

  const [cycleDay, setCycleDay] = useState(10);
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setBankSearch('');
      setCardSearch('');

      if (mode === 'EDIT' && holding) {
        setStep(3);
        setLast4(holding.cardLastFour || '');
        setExpiry(holding.expiryDate || '');
        setCycleDay(holding.billingCycleDay || 10);
        setNote(holding.note || '');
      } else {
        setStep(initialStep);
        setSelectedBankId(initialSelectedBankId || (banks.length > 0 ? banks[0].id : ''));
        setCatalogId(initialCatalogId);
        setCycleDay(10);
        setLast4('');
        setExpiry('');
        setNote('');
      }
    }
  }, [isOpen, mode, holding, initialStep, initialSelectedBankId, initialCatalogId, banks]);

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
    if (mode === 'EDIT' && holding) return holding;
    return catalog.find((c) => c.id === catalogId) || null;
  }, [mode, holding, catalog, catalogId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (mode === 'EDIT' && holding) {
        await api.updateCard(holding.id, {
          cardLastFour: last4.trim(),
          expiryDate: expiry.trim(),
          billingCycleDay: cycleDay,
          note: note.trim(),
        });
        onSuccess('持卡個人設定已成功更新！');
      } else {
        if (!selectedCard) {
          throw new Error('請先選擇欲收納的信用卡產品');
        }
        await api.createCard(getCurrentUserId(), {
          catalogCardId: selectedCard.id,
          bankId: selectedCard.bankId,
          bankName: selectedCard.bankName,
          cardName: selectedCard.cardName,
          billingCycleDay: cycleDay,
          cardColor: selectedCard.cardColor,
          imageUrl: selectedCard.imageUrl,
          cardLastFour: last4.trim() || undefined,
          expiryDate: expiry.trim() || undefined,
          note: note.trim() || undefined,
        });
        onSuccess(selectedCard.cardName);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '操作失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!holding || !onDelete) return;
    onDelete(holding.id);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg bg-white dark:bg-stone-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 space-y-4 max-h-[92vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3 shrink-0">
            <div className="flex items-center gap-2">
              {mode === 'EDIT' && holding?.bank ? (
                <BankLogo bank={holding.bank} size="sm" />
              ) : (
                <div className="w-6 h-6 rounded-lg bg-[#E6F040] flex items-center justify-center text-stone-900 font-bold text-xs">
                  <CreditCard className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              )}
              <h3 className="text-base font-bold truncate text-stone-900 dark:text-white">
                {mode === 'EDIT'
                  ? `持卡設定 · ${holding?.cardName || ''}`
                  : step === 1
                  ? '收納新持卡 · 選擇發卡機構 (1/3)'
                  : step === 2
                  ? `挑選信用卡產品 · ${selectedBank?.shortName || ''} (2/3)`
                  : '設定持卡資訊 (3/3)'}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800 shrink-0">
              {errorMsg}
            </div>
          )}

          {/* ===== 步驟 1: 選擇發卡銀行 (CREATE 模式專屬) ===== */}
          {mode === 'CREATE' && step === 1 && (
            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜尋銀行代號、全名或簡稱..."
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {filteredBanks.map((bank) => {
                  const isSelected = selectedBankId === bank.id;
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(bank.id);
                        setStep(2);
                      }}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                        isSelected
                          ? 'border-[#E6F040] bg-[#E6F040]/10 dark:bg-[#E6F040]/15'
                          : 'border-stone-200/80 dark:border-stone-700/80 hover:bg-stone-50 dark:hover:bg-stone-800'
                      }`}
                    >
                      <BankLogo bank={bank} size="sm" />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold block truncate text-stone-800 dark:text-stone-200">{bank.shortName}</span>
                        <span className="text-[10px] text-stone-400 dark:text-stone-500 block font-mono">
                          {bank.code}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===== 步驟 2: 挑選卡片產品 (CREATE 模式專屬) ===== */}
          {mode === 'CREATE' && step === 2 && (
            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder={`在 ${selectedBank?.shortName || ''} 卡片中搜尋...`}
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                />
              </div>

              {availableCards.length === 0 ? (
                <div className="py-12 text-center text-stone-500 dark:text-stone-400 space-y-3">
                  <p className="text-xs">
                    {selectedBank?.shortName} 尚未在系統中收錄卡片或無符合搜尋結果
                  </p>
                  {onOpenCreateCatalog && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateCatalog();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>收錄新卡片至資料庫</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {availableCards.map((card) => {
                    const isSelected = catalogId === card.id;
                    const hasCustomImage = Boolean(card.imageUrl);

                    return (
                      <div
                        key={card.id}
                        onClick={() => {
                          setCatalogId(card.id);
                          setStep(3);
                        }}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'border-[#E6F040] bg-[#E6F040]/10 dark:bg-[#E6F040]/15'
                            : 'border-stone-200/80 dark:border-stone-700/80 hover:bg-stone-50 dark:hover:bg-stone-800'
                        }`}
                      >
                        <div
                          className={`w-full aspect-[1.586/1] rounded-lg p-2 relative flex flex-col justify-between overflow-hidden shadow-xs ${
                            hasCustomImage
                              ? 'bg-stone-900'
                              : `bg-gradient-to-br ${card.cardColor || 'from-stone-900 to-stone-700'}`
                          }`}
                        >
                          {hasCustomImage && (
                            <CardImage
                              src={card.imageUrl}
                              alt={card.cardName}
                              spinnerSize="xs"
                              hoverScale={false}
                            />
                          )}
                          <div className="relative z-10 flex items-center justify-between">
                            <div className="w-5 h-3.5 rounded bg-gradient-to-tr from-amber-200 to-amber-400 opacity-80" />
                            {card.isDiscontinued && (
                              <span className="px-1 py-0.2 rounded bg-stone-900/90 text-stone-300 text-[8px] font-bold">
                                已停發
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-bold block truncate text-stone-800 dark:text-stone-200">{card.cardName}</span>
                          <span className="text-[10px] text-stone-400 dark:text-stone-500 block font-mono">
                            常態 {card.baseCashbackRate}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800 text-xs">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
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

          {/* ===== 步驟 3: 填寫持卡敏感資料 (CREATE & EDIT 共用) ===== */}
          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm flex-1 overflow-y-auto pr-1">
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
                        <CardImage
                          src={selectedCard.imageUrl}
                          alt={selectedCard.cardName}
                          spinnerSize="xs"
                          hoverScale={false}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block truncate">
                        {selectedCard.cardName}
                      </span>
                      <span className="text-[10px] text-stone-400 dark:text-stone-500 block truncate">
                        發卡銀行：{selectedCard.bankName}
                        {selectedCard.isDiscontinued ? ' · 已停發/下市' : ''}
                      </span>
                    </div>
                  </div>

                  {mode === 'CREATE' && !initialCatalogId && (
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline font-medium shrink-0 ml-2"
                    >
                      更換卡片
                    </button>
                  )}
                </div>
              )}

              <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/70 dark:border-stone-700/60 space-y-3">
                <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#E6F040]" />
                  <span>個人持卡資料（AES-256 加密存儲）</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs block text-stone-600 dark:text-stone-400 mb-1 font-medium">
                      末四碼 (選填)
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="例如 3410"
                      value={last4}
                      onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 font-mono text-center tracking-widest text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs block text-stone-600 dark:text-stone-400 mb-1 font-medium">
                      有效月年 MM/YY (選填)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="12/28"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 font-mono text-center text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs block text-stone-600 dark:text-stone-400 mb-1 font-medium">
                      個人帳單結帳日 (1-31)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={cycleDay}
                      onChange={(e) => setCycleDay(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 text-xs font-mono hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs block text-stone-600 dark:text-stone-400 mb-1 font-medium">
                      自訂備註 / 暱稱
                    </label>
                    <input
                      type="text"
                      placeholder="如：加油主力卡、生活繳費卡"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/80 dark:border-stone-800">
                {mode === 'EDIT' && onDelete ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>從卡夾移除</span>
                  </button>
                ) : mode === 'CREATE' && !initialCatalogId ? (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1 text-xs"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>更換卡片</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
                  >
                    {isSubmitting
                      ? '處理中...'
                      : mode === 'EDIT'
                      ? '儲存變更'
                      : '確認收納進卡夾'}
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
