import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, Calendar, Sparkles, ChevronRight, X, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Card, CashbackRule } from '../services/api.js';

export const CardsPage: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);

  // 新增卡片表單 state
  const [newBank, setNewBank] = useState('');
  const [newCardName, setNewCardName] = useState('');
  const [newCycleDay, setNewCycleDay] = useState(15);
  const [newBaseRate, setNewBaseRate] = useState(1.0);
  const [newLast4, setNewLast4] = useState('');

  // 新增回饋活動表單 state
  const [ruleName, setRuleName] = useState('');
  const [ruleBonusRate, setRuleBonusRate] = useState(3.0);
  const [ruleCap, setRuleCap] = useState(500);
  const [ruleStartDate, setRuleStartDate] = useState('2026-09-01');
  const [ruleEndDate, setRuleEndDate] = useState('2026-12-31');

  useEffect(() => {
    api.getCards().then(setCards);
  }, []);

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBank || !newCardName) return;
    const created = await api.createCard('default-user', {
      bankName: newBank,
      cardName: newCardName,
      billingCycleDay: Number(newCycleDay),
      baseCashbackRate: Number(newBaseRate),
      last4Digits: newLast4 || '8888',
      cardColor: 'from-zinc-900 to-zinc-700',
    });
    setCards([...cards, created]);
    setShowAddCardModal(false);
    setNewBank('');
    setNewCardName('');
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCardId || !ruleName) return;
    const newRule = await api.addCardRule(selectedCardId, {
      name: ruleName,
      bonusRate: Number(ruleBonusRate),
      monthlyCap: Number(ruleCap),
      startDate: ruleStartDate,
      endDate: ruleEndDate,
    });

    setCards(
      cards.map((c) =>
        c.id === selectedCardId
          ? { ...c, rules: [...(c.rules || []), newRule] }
          : c
      )
    );
    setShowAddRuleModal(false);
    setRuleName('');
  };

  const selectedCard = cards.find((c) => c.id === selectedCardId);

  return (
    <div className="pb-24 pt-4 px-4 max-w-2xl mx-auto space-y-6">
      {/* 標題與新增卡片按鈕 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">卡夾管理</h2>
          <p className="text-xs text-neutral-400 mt-0.5">個人私有資產庫，掌握每張卡回饋與週期</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddCardModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black text-xs font-semibold shadow hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          新增卡片
        </button>
      </div>

      {/* Apple Pay 風格疊放立體卡夾 */}
      <div className="relative pt-2 pb-6 space-y-3">
        {cards.map((card, idx) => {
          const isSelected = card.id === selectedCardId;
          return (
            <motion.div
              key={card.id}
              layout
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedCardId(isSelected ? null : card.id)}
              className={`cursor-pointer rounded-2xl p-5 text-white shadow-xl relative overflow-hidden transition-all duration-300 border border-white/10 ${
                card.cardColor || 'from-neutral-900 to-neutral-800'
              } bg-gradient-to-br`}
            >
              {/* 卡片高光質感線條 */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />

              <div className="flex items-start justify-between relative z-10">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-neutral-300 font-medium">
                    {card.bankName}
                  </div>
                  <div className="text-lg font-bold tracking-tight mt-0.5">{card.cardName}</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-white/80" />
                </div>
              </div>

              <div className="mt-8 flex items-end justify-between relative z-10 font-mono text-xs">
                <div>
                  <span className="text-[10px] text-neutral-400 block font-sans">末四碼</span>
                  <span className="tracking-widest">•••• {card.last4Digits || '8888'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 block font-sans">結帳日</span>
                  <span className="text-acid font-semibold">每月 {card.billingCycleDay} 號</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 選定卡片之詳細回饋與檔期活動設定 */}
      <AnimatePresence>
        {selectedCard && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="p-5 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-3">
              <div>
                <span className="text-xs text-neutral-400">{selectedCard.bankName}</span>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  {selectedCard.cardName} 回饋與檔期活動
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRuleModal(true)}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-acid hover:opacity-80 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                設定加碼活動
              </button>
            </div>

            {/* 基礎回饋設定 */}
            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-neutral-50 dark:bg-charcoal">
              <span className="text-neutral-600 dark:text-neutral-400">基礎一般消費回饋</span>
              <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                {selectedCard.baseCashbackRate}% (無上限)
              </span>
            </div>

            {/* 加碼活動清單 */}
            <div className="space-y-3 pt-1">
              <div className="text-xs font-semibold text-neutral-400">進行中或預約活動</div>
              {(!selectedCard.rules || selectedCard.rules.length === 0) ? (
                <div className="text-xs text-neutral-400 text-center py-4">
                  尚未設定特定通路加碼活動
                </div>
              ) : (
                selectedCard.rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="p-3.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-neutral-800 dark:text-acid" />
                        <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {rule.name}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-neutral-900 dark:text-acid">
                        +{rule.bonusRate}%
                      </span>
                    </div>

                    {/* 活動有效起訖日期 */}
                    {(rule.startDate || rule.endDate) && (
                      <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>
                          活動期間: {rule.startDate || '即日起'} ~ {rule.endDate || '無終止日'}
                        </span>
                      </div>
                    )}

                    {/* 每月上限進度條模擬 */}
                    {rule.monthlyCap && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] text-neutral-400">
                          <span>每月上限</span>
                          <span className="font-mono font-medium">NT$ {rule.monthlyCap}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                          <div
                            className="h-full bg-acid rounded-full"
                            style={{ width: '42%' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 新增卡片 Modal */}
      <AnimatePresence>
        {showAddCardModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">新增信用卡</h3>
                <button
                  type="button"
                  onClick={() => setShowAddCardModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddCard} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">發卡銀行</label>
                  <input
                    type="text"
                    required
                    placeholder="例: 台新銀行、國泰世華"
                    value={newBank}
                    onChange={(e) => setNewBank(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">卡片名稱</label>
                  <input
                    type="text"
                    required
                    placeholder="例: 黑狗卡、CUBE卡"
                    value={newCardName}
                    onChange={(e) => setNewCardName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">每月結帳日</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      required
                      value={newCycleDay}
                      onChange={(e) => setNewCycleDay(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">一般回饋率 (%)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      required
                      value={newBaseRate}
                      onChange={(e) => setNewBaseRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">卡片末四碼</label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="8888"
                    value={newLast4}
                    onChange={(e) => setNewLast4(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    儲存卡片
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 新增回饋活動 Modal */}
      <AnimatePresence>
        {showAddRuleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">新增加碼活動</h3>
                <button
                  type="button"
                  onClick={() => setShowAddRuleModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddRule} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">活動名稱</label>
                  <input
                    type="text"
                    required
                    placeholder="例: 行動支付加碼、網購特店加碼"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">加碼回饋率 (%)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      required
                      value={ruleBonusRate}
                      onChange={(e) => setRuleBonusRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">每月回饋上限 (NT$)</label>
                    <input
                      type="number"
                      min={0}
                      value={ruleCap}
                      onChange={(e) => setRuleCap(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">活動啟用日</label>
                    <input
                      type="date"
                      value={ruleStartDate}
                      onChange={(e) => setRuleStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">活動截止日</label>
                    <input
                      type="date"
                      value={ruleEndDate}
                      onChange={(e) => setRuleEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    確認儲存活動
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
