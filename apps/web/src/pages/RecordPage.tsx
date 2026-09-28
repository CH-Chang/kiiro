import React, { useState, useEffect } from 'react';
import { Sparkles, Check, CheckSquare, Square } from 'lucide-react';
import { motion } from 'framer-motion';
import { CustomDropdown, DropdownOption } from '../components/CustomDropdown.js';
import { api, PaymentTool, Card, Channel, Wallet } from '../services/api.js';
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

  if (selectedTool?.requiresPaymentMethod && selectedCard && numAmount > 0) {
    const matchedRule = selectedCard.rules?.find((r) => {
      if (r.channelId && r.channelId !== selectedChannelId) return false;
      if (r.startDate && date < r.startDate) return false;
      if (r.endDate && date > r.endDate) return false;
      return true;
    });

    const calc = calculateCashback({
      amount: numAmount,
      baseRate: selectedCard.baseCashbackRate,
      bonusRate: matchedRule ? matchedRule.bonusRate : 0,
      bonusCap: matchedRule?.monthlyCap,
      usedBonusCap: 0,
    });
    estimatedCashback = calc.cashbackAmount;
    if (matchedRule) matchedRuleName = matchedRule.name;
  }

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
        userId: 'default-user',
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

  const channelOptions: DropdownOption[] = channels.map((ch) => ({
    value: ch.id,
    label: ch.name,
    sublabel: ch.isCustom ? '自訂通路' : '通用通路',
  }));

  return (
    <div className="pb-28 pt-2 px-4 max-w-xl mx-auto space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. 金額置頂大字號核心輸入區 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-6 rounded-3xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-md text-center space-y-2"
        >
          <span className="text-xs uppercase tracking-widest text-neutral-400 font-medium">
            支出金額
          </span>
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl font-mono font-bold text-neutral-400">NT$</span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0"
              autoFocus
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-4xl md:text-5xl font-bold font-mono tracking-tight text-neutral-900 dark:text-neutral-100 bg-transparent text-center focus:outline-none w-full max-w-[280px]"
            />
          </div>

          {/* 預估即時回饋提示 */}
          {estimatedCashback > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-acid/20 dark:bg-acid/25 text-neutral-900 dark:text-acid text-xs font-semibold mt-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                預估回饋 NT$ {estimatedCashback}
                {matchedRuleName ? ` (${matchedRuleName})` : ''}
              </span>
            </motion.div>
          )}
        </motion.div>

        {/* 2. 結構化欄位區 */}
        <div className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-4">
          {/* 日期選擇 */}
          <div>
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              消費日期
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card text-sm font-mono text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
            />
          </div>

          {/* 消費通路 (手刻下拉) */}
          <CustomDropdown
            label="消費通路"
            options={channelOptions}
            value={selectedChannelId}
            onChange={setSelectedChannelId}
            placeholder="請選擇消費通路"
          />

          {/* 第一層：付款方式/工具 (手刻下拉) */}
          <CustomDropdown
            label="第一層：付款工具"
            options={toolOptions}
            value={selectedToolId}
            onChange={setSelectedToolId}
            placeholder="請選擇支付方式"
          />

          {/* 第二層：綁定信用卡 (條件展開) */}
          {selectedTool?.requiresPaymentMethod && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="pt-1"
            >
              <CustomDropdown
                label="第二層：扣款信用卡"
                options={cardOptions}
                value={selectedCardId}
                onChange={setSelectedCardId}
                placeholder="請選擇扣款卡片"
              />
            </motion.div>
          )}

          {/* 多帳本勾選歸屬 (香港旅行 + 家庭共帳) */}
          <div className="pt-2">
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
              歸屬帳本 (可同時歸屬多個專案或家庭帳本)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {wallets.map((w, idx) => {
                const isChecked = selectedWalletIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWallet(w.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs transition-colors ${
                      isChecked
                        ? 'border-neutral-900 dark:border-acid bg-neutral-50 dark:bg-neutral-800 font-semibold'
                        : 'border-kinari-border dark:border-charcoal-border bg-transparent text-neutral-500 hover:bg-neutral-50/50'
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

          {/* 備註 */}
          <div className="pt-1">
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              備註說明 (選填)
            </label>
            <input
              type="text"
              placeholder="例: 香港行李托運費、晚餐聚餐"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
            />
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs text-center">
            {errorMessage}
          </div>
        )}

        {/* 提交按鈕 */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 rounded-2xl bg-acid text-black font-bold text-base shadow-[0_8px_20px_rgba(234,255,0,0.3)] hover:opacity-95 active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
          <span>{isSubmitting ? '儲存中...' : '完成記帳'}</span>
        </motion.button>
      </form>
    </div>
  );
};
