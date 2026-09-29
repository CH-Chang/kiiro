import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Edit3,
  Search,
  ArrowLeft,
  ArrowRight,
  Upload,
  Link as LinkIcon,
  X,
} from 'lucide-react';
import { api, Card, Bank } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';
import { CardImage } from '../../../components/CardImage.js';

// 卡面預設漸層主題
export const CARD_GRADIENTS = [
  { id: 'emerald', label: '松綠墨韻', class: 'from-emerald-900 via-teal-950 to-stone-900' },
  { id: 'rose', label: '緋紅雅緻', class: 'from-rose-900 via-stone-900 to-zinc-950' },
  { id: 'indigo', label: '靛藍星夜', class: 'from-indigo-950 via-slate-900 to-stone-950' },
  { id: 'amber', label: '琥珀琉金', class: 'from-amber-900 via-stone-900 to-zinc-950' },
  { id: 'charcoal', label: '曜黑極簡', class: 'from-zinc-900 via-stone-900 to-black' },
  { id: 'ocean', label: '深藍冰曜', class: 'from-sky-900 via-blue-950 to-stone-950' },
];

interface CatalogWizardModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  targetCard?: Card | null;
  banks: Bank[];
  onClose: () => void;
  onSuccess: (message: string, updatedCard?: any) => void;
}

export const CatalogWizardModal: React.FC<CatalogWizardModalProps> = ({
  isOpen,
  mode,
  targetCard,
  banks,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [bankSearch, setBankSearch] = useState('');

  // 表單資料 (無常態一般消費回饋率)
  const [bankId, setBankId] = useState('');
  const [bankName, setBankName] = useState('');
  const [cardName, setCardName] = useState('');
  const [color, setColor] = useState(CARD_GRADIENTS[0].class);
  const [imageType, setImageType] = useState<'NONE' | 'URL' | 'UPLOAD'>('NONE');
  const [imageUrl, setImageUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 初始化與模式切換
  useEffect(() => {
    if (!isOpen) return;

    setErrorMsg(null);
    setBankSearch('');

    if (mode === 'EDIT' && targetCard) {
      setBankId(targetCard.bankId || '');
      setBankName(targetCard.bankName || '');
      setCardName(targetCard.cardName || '');
      setColor(targetCard.cardColor || CARD_GRADIENTS[0].class);
      setImageUrl(targetCard.imageUrl || '');
      setImageType(targetCard.imageUrl ? 'URL' : 'NONE');
      setStep(3); // 編輯時預設停在名稱步驟，可隨時點頂部步驟 1、2 切換
    } else {
      // 收錄新卡片
      const defaultBank = banks[0];
      setBankId(defaultBank ? defaultBank.id : '');
      setBankName(defaultBank ? (defaultBank.shortName || defaultBank.name) : '');
      setCardName('');
      setColor(CARD_GRADIENTS[0].class);
      setImageUrl('');
      setImageType('NONE');
      setStep(1);
    }
  }, [isOpen, mode, targetCard, banks]);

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

  const currentBank = useMemo(() => {
    return banks.find((b) => b.id === bankId) || banks[0];
  }, [banks, bankId]);

  // 圖片上傳處理
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('圖片大小請限制在 2MB 以下');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setImageUrl(result);
      setImageType('UPLOAD');
    };
    reader.readAsDataURL(file);
  };

  // 提交儲存 (收錄或更新)
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cardName.trim()) {
      setErrorMsg('請輸入卡片名稱');
      return;
    }

    const targetBank = banks.find((b) => b.id === bankId);
    const resolvedBankName = targetBank?.shortName || targetBank?.name || bankName || '自訂銀行';
    const resolvedImageUrl = (imageType === 'URL' || imageType === 'UPLOAD') ? imageUrl.trim() : '';

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (mode === 'CREATE') {
        const created = await api.createCatalogCard({
          bankId: bankId || undefined,
          bankName: resolvedBankName,
          cardName: cardName.trim(),
          cardColor: color,
          imageUrl: resolvedImageUrl || undefined,
        });
        onSuccess(`成功收錄「${cardName}」至系統資料庫！`, created);
      } else if (targetCard) {
        const updated = await api.updateCard(targetCard.id, {
          bankId: bankId || undefined,
          bankName: resolvedBankName,
          cardName: cardName.trim(),
          cardColor: color,
          imageUrl: resolvedImageUrl,
        });
        onSuccess(`卡片「${cardName}」外觀與屬性已成功儲存！`, updated);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '操作失敗');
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
          className="w-full max-w-xl bg-white dark:bg-stone-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 max-h-[90vh] overflow-y-auto space-y-5"
        >
          {/* 頂部 Header 與步驟指示 */}
          <div className="space-y-3 border-b border-stone-200/80 dark:border-stone-800 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2 text-stone-900 dark:text-stone-100">
                  {mode === 'CREATE' ? (
                    <>
                      <Plus className="w-5 h-5 text-[#E6F040]" />
                      <span>收錄新卡片至資料庫</span>
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-5 h-5 text-[#E6F040]" />
                      <span>編輯卡片產品屬性</span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-stone-400 dark:text-stone-500 mt-0.5">
                  {mode === 'CREATE'
                    ? '步驟式引導建立公共卡片目錄，方便全體使用者一鍵收納'
                    : '調整卡片發卡機構、卡面自訂外觀或產品名稱'}
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 步驟指示器 (1: 選銀行 -> 2: 選卡面 -> 3: 填名稱) */}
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
                <span>選擇銀行</span>
              </button>

              <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

              <button
                type="button"
                onClick={() => bankId && setStep(2)}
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
                <span>卡面外觀</span>
              </button>

              <div className="h-px w-8 bg-stone-200 dark:bg-stone-700" />

              <button
                type="button"
                onClick={() => bankId && setStep(3)}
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
                <span>卡片名稱</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          {/* ===== 步驟 1: 大面積多 Logo 銀行清單 ===== */}
          {step === 1 && (
            <div className="space-y-3.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="搜尋銀行名稱或機構代碼 (如：國泰、812、013)..."
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  autoFocus
                />
              </div>

              <div className="text-[11px] text-stone-500 dark:text-stone-400 flex justify-between items-center px-0.5">
                <span>共找到 {filteredBanks.length} 家機構</span>
                <span>點選銀行自動進入下一步</span>
              </div>

              {/* 大面積多 Logo 清單格狀排版 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto p-1 scrollbar-thin">
                {filteredBanks.map((b) => {
                  const isSelected = bankId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBankId(b.id);
                        setBankName(b.shortName || b.name);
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

          {/* ===== 步驟 2: 設定卡面外觀 ===== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* 即時卡面擬物預覽 */}
              <div className="flex items-center justify-center p-3 bg-stone-50 dark:bg-stone-900/40 rounded-2xl border border-stone-200/60 dark:border-stone-800/60">
                <div
                  className={`w-56 aspect-[1.586/1] rounded-xl p-3.5 relative flex flex-col justify-between overflow-hidden shadow-md transition-all group ${
                    imageUrl
                      ? 'bg-stone-900'
                      : `bg-gradient-to-br ${color}`
                  }`}
                >
                  {imageUrl && (
                    <>
                      <CardImage
                        src={imageUrl}
                        alt="預覽"
                        spinnerSize="md"
                        hoverScale={false}
                      />
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    </>
                  )}
                  <div className="relative z-10 flex items-center justify-between">
                    <BankLogo bank={currentBank} bankName={bankName} size="sm" />
                  </div>
                  <div className="relative z-10">
                    <h4 className="text-sm font-bold text-white tracking-wide truncate">
                      {cardName || '卡片外觀預覽'}
                    </h4>
                    <span className="text-[10px] text-stone-300 font-mono">
                      {bankName || '發卡機構'}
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
                        setImageType('NONE');
                        setImageUrl('');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        imageType === 'NONE'
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                          : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                      }`}
                    >
                      色票漸層
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageType('UPLOAD')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        imageType === 'UPLOAD'
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                          : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                      }`}
                    >
                      檔案上傳
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageType('URL')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        imageType === 'URL'
                          ? 'bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 font-medium'
                          : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                      }`}
                    >
                      圖片網址
                    </button>
                  </div>
                </div>

                {imageType === 'NONE' && (
                  <div className="grid grid-cols-3 gap-2">
                    {CARD_GRADIENTS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setColor(g.class);
                          setImageUrl('');
                        }}
                        className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 ${
                          color === g.class && !imageUrl
                            ? 'border-[#E6F040] ring-2 ring-[#E6F040]/30 bg-stone-100 dark:bg-stone-800'
                            : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:border-stone-300 dark:hover:border-stone-600'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-gradient-to-tr ${g.class}`} />
                        <span className="text-[11px] truncate font-medium text-stone-700 dark:text-stone-200">{g.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {imageType === 'UPLOAD' && (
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
                    {imageUrl && (
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>已選定上傳圖檔</span>
                        <button
                          type="button"
                          onClick={() => setImageUrl('')}
                          className="text-rose-500 hover:underline"
                        >
                          清除圖片
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {imageType === 'URL' && (
                  <div className="space-y-2">
                    <div className="relative">
                      <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="url"
                        placeholder="貼上卡面圖片網址 (https://...)"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>上一步：更換銀行</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs"
                >
                  <span>下一步：填寫名稱</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ===== 步驟 3: 填寫卡片名稱 (無預設常態回饋率) ===== */}
          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 已選銀行摘要 */}
              <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BankLogo bank={currentBank} size="sm" />
                  <div>
                    <span className="text-xs font-bold block text-stone-900 dark:text-stone-100">{bankName}</span>
                    <span className="text-[10px] text-stone-400">機構代碼 {currentBank?.code}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[#9aa214] dark:text-[#E6F040] hover:underline font-medium"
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
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  autoFocus
                  required
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-200/80 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>上一步：調整卡面</span>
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
                    disabled={isSubmitting || !cardName.trim()}
                    className="px-5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs flex items-center gap-1"
                  >
                    {isSubmitting
                      ? '儲存中...'
                      : mode === 'CREATE'
                      ? '確認完成收錄'
                      : '儲存卡片變更'}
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
