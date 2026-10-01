import React, { useState, useEffect } from 'react';
import { Sparkles, Check, CheckSquare, Square, Calendar as CalendarIcon, ChevronDown, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomDropdown, DropdownOption } from '../components/CustomDropdown.js';
import { api, PaymentTool, Card, Channel, Wallet, getCurrentUserId } from '../services/api.js';
import { calculateCashback } from '@kiiro/shared';

interface RecordPageProps {
  currentWalletId: string;
  onSuccess: () => void;
}

export const RecordPage: React.FC<RecordPageProps> = ({ currentWalletId, onSuccess }) => {
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [tools, setTools] = useState<PaymentTool[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);

  const [selectedToolId, setSelectedToolId] = useState<string>('');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [selectedWalletIds, setSelectedWalletIds] = useState<string[]>([currentWalletId]);
  const [note, setNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    Promise.all([
      api.getPaymentTools(),
      api.getCards(),
      api.getChannels(),
      api.getWallets(),
    ]).then(([toolsData, cardsData, channelsData, walletsData]) => {
      setTools(toolsData);
      setCards(cardsData);
      setChannels(channelsData);
      setWallets(walletsData);

      if (toolsData.length > 0) setSelectedToolId(toolsData[0].id);
      if (cardsData.length > 0) setSelectedCardId(cardsData[0].id);
      if (channelsData.length > 0) setSelectedChannelId(channelsData[0].id);
      if (walletsData.length > 0 && !selectedWalletIds.includes(currentWalletId)) {
        setSelectedWalletIds([walletsData[0].id]);
      }
    });
  }, [currentWalletId]);

  const selectedTool = tools.find((t) => t.id === selectedToolId);
  const selectedCard = cards.find((c) => c.id === selectedCardId);
  const selectedChannel = channels.find((c) => c.id === selectedChannelId);

  // 試算預估回饋
  const numAmount = Number(amount) || 0;
  let estimatedCashback = 0;
  let matchedRuleName = '';
  let rulePeriodText = '常態基礎回饋 · 無起訖限制';

  if (selectedTool?.requiresPaymentMethod && selectedCard && numAmount > 0) {
    // 優先匹配限定指定通路或支付工具的加碼活動
    const specificRule = selectedCard.rules?.find((r) => {
      if (r.channelId && r.channelId !== selectedChannelId) return false;
      if (r.paymentToolId && r.paymentToolId !== selectedToolId) return false;
      if (!r.channelId && !r.paymentToolId) return false;
      if (r.startDate && date < r.startDate) return false;
      if (r.endDate && date > r.endDate) return false;
      return true;
    });

    // 匹配全通路常態基礎回饋活動規則
    const baseRule = selectedCard.rules?.find((r) => {
      if (r.channelId || r.paymentToolId) return false;
      if (r.startDate && date < r.startDate) return false;
      if (r.endDate && date > r.endDate) return false;
      return true;
    });

    const activeBaseRate = baseRule ? Number(baseRule.rate ?? baseRule.bonusRate ?? 0) : Number(selectedCard.baseCashbackRate || 0);
    const activeBonusRate = specificRule ? Number(specificRule.rate ?? specificRule.bonusRate ?? 0) : 0;

    const calc = calculateCashback({
      amount: numAmount,
      baseRate: activeBaseRate,
      bonusRate: activeBonusRate,
      bonusCap: specificRule?.monthlyCap || specificRule?.maxCashback,
      usedBonusCap: 0,
    });
    estimatedCashback = calc.cashbackAmount;

    if (specificRule) {
      matchedRuleName = `${specificRule.campaignName || specificRule.name} (+${activeBonusRate}%) + 常態基礎 ${activeBaseRate}%`;
      rulePeriodText = `活動期間：${specificRule.startDate || '常態'} ~ ${specificRule.endDate || '無期限'} (檔期加碼生效中)`;
    } else if (baseRule) {
      matchedRuleName = `${baseRule.campaignName || baseRule.name} (基礎回饋 ${activeBaseRate}%)`;
      rulePeriodText = `常態活動：${baseRule.startDate || '常態'} ~ ${baseRule.endDate || '無期限'}`;
    } else {
      matchedRuleName = `${selectedCard.bankName} ${selectedCard.cardName} 基礎回饋 ${activeBaseRate}%`;
      rulePeriodText = '卡片一般基礎回饋';
    }
  }

  const netAmount = Math.max(0, numAmount - estimatedCashback);

  const toggleWallet = (id: string) => {
    if (selectedWalletIds.includes(id)) {
      if (selectedWalletIds.length > 1) {
        setSelectedWalletIds(selectedWalletIds.filter((wId) => wId !== id));
      }
    } else {
      setSelectedWalletIds([...selectedWalletIds, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numAmount || numAmount <= 0) {
      setErrorMessage('請輸入有效金額');
      return;
    }
    if (selectedWalletIds.length === 0) {
      setErrorMessage('請至少選擇一個歸屬帳本');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await api.createTransaction({
        userId: getCurrentUserId(),
        paymentToolId: selectedToolId,
        paymentMethodId: selectedTool?.requiresPaymentMethod ? selectedCardId : undefined,
        channelId: selectedChannelId,
        originalAmount: numAmount,
        transactionDate: date,
        walletIds: selectedWalletIds,
        note,
      });
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || '儲存失敗，請重試');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toolOptions: DropdownOption[] = tools.map((t) => ({
    value: t.id,
    label: t.name,
    sublabel: t.requiresPaymentMethod ? '需要信用卡/帳戶' : '無須綁定',
  }));

  const cardOptions: DropdownOption[] = cards.map((c) => ({
    value: c.id,
    label: `${c.bankName} ${c.cardName}`,
    sublabel: `結帳日 ${c.billingCycleDay} 號 • 基礎回饋 ${c.baseCashbackRate}%`,
  }));

  return (
    <div className="pb-28 pt-2 px-4 max-w-2xl mx-auto space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 頂部次要資訊：日期選擇 */}
        <div className="flex items-center justify-between text-xs px-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-acid" />
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              記錄新支出
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-neutral-500 bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border px-3 py-1.5 rounded-xl shadow-xs">
            <CalendarIcon className="w-3.5 h-3.5 text-neutral-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent font-medium text-xs focus:outline-none cursor-pointer text-neutral-800 dark:text-neutral-200"
            />
          </div>
        </div>

        {/* 核心焦點 1：超大字金額 Hero Display (主次分明，原型 record.html 視覺) */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-charcoal-card rounded-3xl p-6 sm:p-8 border border-kinari-border dark:border-charcoal-border space-y-3 text-center shadow-xs"
        >
          <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
            消費金額 (原價面額)
          </div>

          <div className="flex items-baseline justify-center gap-2">
            <span className="text-2xl sm:text-3xl font-light text-neutral-400 font-mono">NT$</span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0"
              autoFocus
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-64 sm:w-80 text-center text-4xl sm:text-5xl font-black font-mono tracking-tight bg-transparent focus:outline-none text-neutral-900 dark:text-neutral-100"
            />
          </div>

          {/* 說明備註小輸入 */}
          <div className="pt-2">
            <input
              type="text"
              placeholder="點此輸入備註 (如：行李托運費、全聯買菜、鼎泰豐晚餐)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full text-center text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white focus:text-neutral-900 dark:focus:text-white bg-transparent focus:outline-none py-1 transition-colors"
            />
          </div>
        </motion.div>

        {/* 核心焦點 2：兩層式支付方式（支付工具 ➔ 底層綁定信用卡） */}
        <div className="bg-white dark:bg-charcoal-card rounded-2xl p-5 sm:p-6 border border-kinari-border dark:border-charcoal-border space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-kinari-border dark:border-charcoal-border">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-acid" />
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                付款方式與底層卡片組合
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">雙層結構精算</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 第一層：支付工具 */}
            <CustomDropdown
              label="第一層：支付工具 (Gateway)"
              options={toolOptions}
              value={selectedToolId}
              onChange={setSelectedToolId}
              placeholder="請選擇支付方式"
            />

            {/* 第二層：底層綁定扣款信用卡 */}
            {selectedTool?.requiresPaymentMethod ? (
              <CustomDropdown
                label="第二層：底層扣款信用卡"
                options={cardOptions}
                value={selectedCardId}
                onChange={setSelectedCardId}
                placeholder="請選擇扣款卡片"
              />
            ) : (
              <div className="space-y-1.5 opacity-40">
                <label className="block text-[11px] font-medium text-neutral-400">
                  第二層：底層扣款信用卡
                </label>
                <div className="w-full px-3.5 py-2.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-400">
                  此支付方式無須綁定信用卡
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 核心焦點 3：消費通路膠囊標籤 (支援直覺點選，平板與電腦靈活排列) */}
        <div className="bg-white dark:bg-charcoal-card rounded-2xl p-5 sm:p-6 border border-kinari-border dark:border-charcoal-border space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
              消費通路 / 商家 (自動比對檔期加碼)
            </label>
            <span className="text-[11px] text-neutral-400">點選立即套用</span>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {channels.map((ch) => {
              const isSelected = ch.id === selectedChannelId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`px-3 py-2 rounded-xl transition-all font-medium text-xs ${
                    isSelected
                      ? 'bg-acid text-black font-bold shadow-xs scale-[1.02]'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border border-kinari-border dark:border-charcoal-border text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {ch.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 多帳本勾選歸屬 (香港旅行 + 家庭共帳) */}
        <div className="bg-white dark:bg-charcoal-card rounded-2xl p-5 sm:p-6 border border-kinari-border dark:border-charcoal-border space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
              歸屬帳本 (可同時歸屬多個專案或家庭帳本)
            </label>
            <span className="text-[10px] text-neutral-400">已選 {selectedWalletIds.length} 個</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {wallets.map((w) => {
              const isChecked = selectedWalletIds.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => toggleWallet(w.id)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-left text-xs transition-all ${
                    isChecked
                      ? 'border-neutral-900 dark:border-acid bg-neutral-50 dark:bg-neutral-800/80 font-semibold text-neutral-900 dark:text-white shadow-xs'
                      : 'border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card text-neutral-500 hover:bg-neutral-50/50'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-neutral-900 dark:text-acid shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-neutral-400 shrink-0" />
                  )}
                  <span className="truncate">{w.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 核心焦點 4：即時回饋折抵動態試算看板 (含活動檔期起訖提示) */}
        <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-5 sm:p-6 space-y-3 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-neutral-400">
                MATCHED CAMPAIGN / 檔期活動比對
              </div>
              <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100 mt-1">
                {matchedRuleName || '全通路一般消費基礎回饋'}
              </div>
              <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                {rulePeriodText}
              </div>
            </div>
            {estimatedCashback > 0 ? (
              <span className="px-2 py-0.5 rounded bg-acid text-black text-[10px] font-bold">
                檔期進行中
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-[10px] font-medium">
                常態回饋
              </span>
            )}
          </div>

          {/* 金額對比與回饋結果 */}
          <div className="pt-3 border-t border-kinari-border dark:border-charcoal-border flex items-end justify-between">
            <div>
              <span className="text-xs text-neutral-400">扣除回饋後實付淨額</span>
              <div className="text-2xl font-black font-mono text-neutral-900 dark:text-white mt-0.5">
                NT$ {netAmount.toLocaleString()}
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-neutral-400">卡片現省</span>
              <div className="text-sm font-bold font-mono text-black dark:text-neutral-900 mt-0.5 bg-acid px-2.5 py-0.5 rounded">
                - NT$ {estimatedCashback.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs text-center">
            {errorMessage}
          </div>
        )}

        {/* 送出按鈕 (具備彈性縮放回饋 active:scale-95，按鈕文案維持「完成記帳」符合E2E) */}
        <motion.button
          whileTap={{ scale: 0.99 }}
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 rounded-2xl bg-acid hover:opacity-95 active:scale-[0.99] text-black font-bold text-sm tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
          <span>{isSubmitting ? '儲存中...' : '完成記帳'}</span>
        </motion.button>
      </form>
    </div>
  );
};

