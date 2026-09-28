import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, Calendar, Sparkles, ChevronRight, X, Clock, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Card, CashbackRule } from '../services/api.js';

export const CardsPage: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedBankFilter, setSelectedBankFilter] = useState<string>('ALL');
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
    api.getCards().then((res) => {
      setCards(res);
      if (res.length > 0) {
        setSelectedCardId(res[0].id);
      }
    });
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
    setSelectedCardId(created.id);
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
          : c,
      ),
    );
    setShowAddRuleModal(false);
    setRuleName('');
  };

  // 銀行快篩列表
  const uniqueBanks = Array.from(new Set(cards.map((c) => c.bankName)));
  const filteredCards =
    selectedBankFilter === 'ALL'
      ? cards
      : cards.filter((c) => c.bankName === selectedBankFilter);

  const selectedCard = cards.find((c) => c.id === selectedCardId);

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* 頁面標題列 (依 prototype/cards.html 設計) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <span>卡夾管理</span>
            <span className="text-xs font-normal text-neutral-400 font-mono hidden sm:inline">
              (Apple Wallet Style)
            </span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            依銀行分類歸戶 · 點選任一卡片展開當期結帳週期與加碼回饋上限進度
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddCardModal(true)}
          className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>新增卡片</span>
        </button>
      </div>

      {/* 銀行標籤快篩 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <button
          type="button"
          onClick={() => setSelectedBankFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-full font-medium shrink-0 transition-colors ${
            selectedBankFilter === 'ALL'
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
              : 'bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          全部銀行 ({cards.length})
        </button>
        {uniqueBanks.map((bank) => {
          const count = cards.filter((c) => c.bankName === bank).length;
          const isActive = selectedBankFilter === bank;
          return (
            <button
              key={bank}
              type="button"
              onClick={() => setSelectedBankFilter(bank)}
              className={`px-3.5 py-1.5 rounded-full font-medium shrink-0 transition-colors ${
                isActive
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
                  : 'bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {bank} ({count})
            </button>
          );
        })}
      </div>

      {/* 擬真卡片展示區塊 (響應式 RWD 網格：手機單欄，平板 2 欄，電腦 3 欄) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCards.map((card) => {
          const isSelected = card.id === selectedCardId;
          return (
            <motion.div
              key={card.id}
              layout
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedCardId(isSelected ? null : card.id)}
              className={`apple-card relative h-52 rounded-2xl p-5 text-white bg-gradient-to-br from-[#1C1C1E] via-[#2C2C2E] to-[#121214] border flex flex-col justify-between cursor-pointer select-none overflow-hidden transition-all duration-300 shadow-lg ${
                isSelected
                  ? 'border-acid ring-2 ring-acid/40 shadow-[0_8px_30px_rgba(234,255,0,0.2)]'
                  : 'border-[#3A3A3C] hover:border-neutral-500'
              }`}
            >
              {/* 頂部：發卡行、卡名與 EMV 晶片 */}
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono tracking-widest text-neutral-300 uppercase font-medium">
                    {card.bankName}
                  </span>
                  <div className="text-base font-extrabold tracking-tight text-white">
                    {card.cardName}
                  </div>
                </div>
                {/* 金色模擬 EMV 晶片 */}
                <div className="w-9 h-7 rounded-md bg-gradient-to-tr from-amber-400 via-amber-200 to-amber-500 border border-amber-600/50 flex items-center justify-center shadow-inner shrink-0">
                  <div className="w-6 h-4 border border-amber-700/40 rounded-xs" />
                </div>
              </div>

              {/* 卡面中間：末四碼 */}
              <div className="text-xs text-neutral-400 font-mono tracking-widest">
                •••• •••• •••• {card.last4Digits || '8888'}
              </div>

              {/* 卡片底部：結帳日與基礎回饋 */}
              <div className="flex justify-between items-end border-t border-neutral-700/60 pt-2.5 text-xs">
                <div>
                  <div className="text-[9px] text-neutral-400 uppercase tracking-wider">
                    結帳日
                  </div>
                  <div className="font-mono font-bold text-white">
                    每月 {card.billingCycleDay} 號
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] text-neutral-400 uppercase tracking-wider">
                    基礎回饋
                  </div>
                  <div className="font-mono font-bold text-acid">
                    {card.baseCashbackRate}% (無上限)
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 選取卡片之檔期加碼活動詳細看板 (展開於網格下方) */}
      <AnimatePresence mode="wait">
        {selectedCard && (
          <motion.div
            key={selectedCard.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-kinari-border dark:border-charcoal-border pb-3">
              <div>
                <span className="text-xs text-neutral-400 font-medium">
                  {selectedCard.bankName}
                </span>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <span>{selectedCard.cardName} 回饋與檔期活動</span>
                  <span className="text-xs font-normal text-neutral-400 font-mono">
                    (共 {selectedCard.rules?.length || 0} 個活動)
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRuleModal(true)}
                className="px-3 py-1.5 rounded-lg border border-kinari-border dark:border-charcoal-border text-xs font-semibold hover:border-neutral-900 dark:hover:border-neutral-200 transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>設定加碼活動</span>
              </button>
            </div>

            {/* 基礎回饋標記 */}
            <div className="p-3.5 rounded-xl bg-neutral-50/70 dark:bg-neutral-800/40 border border-kinari-border dark:border-charcoal-border flex items-center justify-between text-xs">
              <span className="text-neutral-600 dark:text-neutral-300 font-medium">
                基礎一般消費回饋
              </span>
              <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                {selectedCard.baseCashbackRate}% (無上限)
              </span>
            </div>

            {/* 加碼活動清單 */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                進行中或預約活動
              </div>

              {(!selectedCard.rules || selectedCard.rules.length === 0) ? (
                <div className="py-6 text-center text-xs text-neutral-400">
                  目前尚無設定加碼檔期活動，可點擊上方按鈕新增！
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedCard.rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-4 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal space-y-2 hover:border-neutral-400 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                          {rule.name}
                        </span>
                        <span className="text-xs font-mono font-bold text-acid bg-black px-2 py-0.5 rounded">
                          +{rule.bonusRate}%
                        </span>
                      </div>

                      <div className="text-[11px] text-neutral-400 flex items-center justify-between font-mono">
                        <span>
                          活動期間: {rule.startDate || '2026-01-01'} ~ {rule.endDate || '2026-12-31'}
                        </span>
                        {rule.monthlyCap && (
                          <span className="text-neutral-500 font-medium">
                            每月上限 NT$ {rule.monthlyCap}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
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
              className="w-full max-w-md bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-3">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  新增信用卡
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddCardModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddCard} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    發卡銀行
                  </label>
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
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    卡片名稱
                  </label>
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
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      每月結帳日
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={newCycleDay}
                      onChange={(e) => setNewCycleDay(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      一般回饋率 (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={newBaseRate}
                      onChange={(e) => setNewBaseRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    卡片末四碼
                  </label>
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

      {/* 新增檔期活動 Modal */}
      <AnimatePresence>
        {showAddRuleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-3">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  設定檔期加碼活動
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddRuleModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddRule} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    活動名稱
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例: 行動支付加碼、網購精選 3%"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      加碼回饋率 (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={ruleBonusRate}
                      onChange={(e) => setRuleBonusRate(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      每月回饋上限 (NT$)
                    </label>
                    <input
                      type="number"
                      value={ruleCap}
                      onChange={(e) => setRuleCap(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      開始日期
                    </label>
                    <input
                      type="date"
                      value={ruleStartDate}
                      onChange={(e) => setRuleStartDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">
                      結束日期
                    </label>
                    <input
                      type="date"
                      value={ruleEndDate}
                      onChange={(e) => setRuleEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    儲存活動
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
