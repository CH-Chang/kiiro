import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { api, CashbackRule, Channel, PaymentTool } from '../../../services/api.js';

interface RuleModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  cardId: string;
  targetRule?: CashbackRule | null;
  channels: Channel[];
  tools: PaymentTool[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const RuleModal: React.FC<RuleModalProps> = ({
  isOpen,
  mode,
  cardId,
  targetRule,
  channels,
  tools,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [rate, setRate] = useState(3.0);
  const [hasCap, setHasCap] = useState(true);
  const [cap, setCap] = useState(500);
  const [channelId, setChannelId] = useState('');
  const [toolId, setToolId] = useState('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);

    if (mode === 'EDIT' && targetRule) {
      setName(targetRule.campaignName || targetRule.name || '');
      setRate(Number(targetRule.rate ?? targetRule.bonusRate ?? 0));
      setHasCap(targetRule.maxCashback !== undefined && targetRule.maxCashback !== null);
      setCap(Number(targetRule.maxCashback ?? targetRule.monthlyCap ?? 500));
      setChannelId(targetRule.channelId || '');
      setToolId(targetRule.paymentToolId || '');
      setStartDate(targetRule.startDate || '2026-01-01');
      setEndDate(targetRule.endDate || '2026-12-31');
    } else {
      setName('');
      setRate(3.0);
      setHasCap(true);
      setCap(500);
      setChannelId('');
      setToolId('');
      setStartDate('2026-01-01');
      setEndDate('2026-12-31');
    }
  }, [isOpen, mode, targetRule]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardId) return;
    if (!name.trim()) {
      setErrorMsg('請填寫活動名稱');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        name: name.trim(),
        campaignName: name.trim(),
        rate: Number(rate),
        bonusRate: Number(rate),
        monthlyCap: hasCap ? Number(cap) : undefined,
        maxCashback: hasCap ? Number(cap) : undefined,
        channelId: channelId || undefined,
        paymentToolId: toolId || undefined,
        startDate,
        endDate,
      };

      if (mode === 'CREATE') {
        await api.addCardRule(cardId, payload);
        onSuccess(`成功建立活動規則「${name}」`);
      } else if (targetRule) {
        await api.updateCardRule(targetRule.id, payload);
        onSuccess(`活動規則「${name}」已更新`);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || '儲存活動規則失敗');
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
          className="w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200/80 dark:border-stone-800 space-y-4 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800 pb-3">
            <h3 className="text-base font-bold flex items-center gap-2 text-stone-900 dark:text-stone-100">
              <Sparkles className="w-4 h-4 text-[#E6F040]" />
              <span>{mode === 'CREATE' ? '新增活動規則' : '編輯活動規則'}</span>
            </h3>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
            {/* 活動名稱 */}
            <div className="space-y-1.5">
              <label className="font-semibold block text-stone-700 dark:text-stone-300">
                活動名稱 *
              </label>
              <input
                type="text"
                placeholder="例如：全通路常態一般消費、指定串流影音加碼"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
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
                    onClick={() => setHasCap(!hasCap)}
                    className="text-[11px] text-stone-500 dark:text-stone-400 hover:underline"
                  >
                    {hasCap ? '設為無上限' : '設有上限'}
                  </button>
                </div>
                {hasCap ? (
                  <input
                    type="number"
                    min={1}
                    value={cap}
                    onChange={(e) => setCap(Number(e.target.value))}
                    placeholder="例如 500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                  />
                ) : (
                  <div className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-stone-400 dark:text-stone-500 text-center font-mono text-xs">
                    無上限
                  </div>
                )}
              </div>
            </div>

            {/* 通路與支付工具指定 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold block text-stone-700 dark:text-stone-300">
                  適用通路
                </label>
                <select
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                >
                  <option value="" className="dark:bg-stone-800 dark:text-stone-100">全通路 (不限)</option>
                  {channels.map((ch) => (
                    <option key={ch.id} value={ch.id} className="dark:bg-stone-800 dark:text-stone-100">
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block text-stone-700 dark:text-stone-300">
                  適用支付工具
                </label>
                <select
                  value={toolId}
                  onChange={(e) => setToolId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all"
                >
                  <option value="" className="dark:bg-stone-800 dark:text-stone-100">全部支付方式 (實體/行動)</option>
                  {tools.map((t) => (
                    <option key={t.id} value={t.id} className="dark:bg-stone-800 dark:text-stone-100">
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 活動起訖日 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold block text-stone-700 dark:text-stone-300">
                  開始日期
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all [color-scheme:light] dark:[color-scheme:dark]"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold block text-stone-700 dark:text-stone-300">
                  結束日期
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 font-mono text-xs hover:border-[#E6F040]/80 dark:hover:border-[#E6F040]/70 outline-none focus:outline-none focus:border-[#E6F040] focus:ring-2 focus:ring-[#E6F040]/30 transition-all [color-scheme:light] dark:[color-scheme:dark]"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-200/80 dark:border-stone-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 transition"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition disabled:opacity-50 shadow-xs"
              >
                {isSubmitting ? '儲存中...' : mode === 'CREATE' ? '確認新增' : '儲存活動'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
