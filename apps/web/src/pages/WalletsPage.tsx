import React, { useState, useEffect } from 'react';
import { BookOpen, Users, Plus, KeyRound, Copy, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Wallet } from '../services/api.js';

interface WalletsPageProps {
  currentWalletId: string;
  onSelectWallet: (id: string) => void;
}

export const WalletsPage: React.FC<WalletsPageProps> = ({ currentWalletId, onSelectWallet }) => {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [inviteInput, setInviteInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    api.getWallets().then(setWallets);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWalletName.trim()) return;
    const created = await api.createWallet('default-user', newWalletName.trim(), isShared);
    setWallets([...wallets, created]);
    setNewWalletName('');
    setShowCreateModal(false);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    const joined = await api.joinWallet('default-user', inviteInput.trim());
    setWallets([...wallets, joined]);
    setInviteInput('');
    setShowJoinModal(false);
  };

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="pb-24 pt-4 px-4 max-w-2xl mx-auto space-y-6">
      {/* 頂部操作列 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">帳本管理</h2>
          <p className="text-xs text-neutral-400 mt-0.5">獨立管理個人專案與家庭共用記帳本</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJoinModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-neutral-400" />
            輸入代碼
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black text-xs font-semibold shadow hover:opacity-90 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            新建帳本
          </button>
        </div>
      </div>

      {/* 帳本列表 */}
      <div className="space-y-3">
        {wallets.map((wallet) => {
          const isCurrent = wallet.id === currentWalletId;
          return (
            <motion.div
              key={wallet.id}
              whileHover={{ y: -2 }}
              className={`p-5 rounded-2xl border transition-all ${
                isCurrent
                  ? 'border-neutral-900 dark:border-acid bg-white dark:bg-charcoal-card shadow-md'
                  : 'border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card/70'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                      {wallet.name}
                    </h3>
                    {wallet.isShared ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center gap-1 font-medium">
                        <Users className="w-3 h-3" />
                        共用帳本
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 font-medium">
                        個人私有
                      </span>
                    )}
                  </div>

                  {/* 邀請碼區域 */}
                  {wallet.isShared && wallet.inviteCode && (
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-neutral-400">專屬 6 碼邀請碼:</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(wallet.inviteCode, wallet.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-charcoal text-xs font-mono font-bold text-neutral-800 dark:text-acid hover:opacity-80 transition-opacity"
                      >
                        <span>{wallet.inviteCode}</span>
                        {copiedId === wallet.id ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3 text-neutral-400" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  {isCurrent ? (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-acid/20 text-neutral-900 dark:text-acid font-bold">
                      當前使用中
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectWallet(wallet.id)}
                      className="text-xs px-3 py-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 font-medium transition-colors"
                    >
                      切換至此帳本
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 新建帳本 Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">新建記帳本</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1.5">帳本名稱</label>
                  <input
                    type="text"
                    required
                    placeholder="例: 香港五日遊、小家庭開銷"
                    value={newWalletName}
                    onChange={(e) => setNewWalletName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-charcoal text-xs">
                  <div>
                    <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                      開放成員共用
                    </div>
                    <div className="text-[11px] text-neutral-400">產生 6 碼邀請碼，可共享此帳本</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isShared}
                    onChange={(e) => setIsShared(e.target.checked)}
                    className="w-4 h-4 rounded text-neutral-900 focus:ring-acid"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    建立帳本
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 輸入邀請碼加入 Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  加入他人帳本
                </h3>
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleJoin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1.5">
                    請輸入 6 碼英數邀請碼
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="例: HK2026"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-center text-lg font-mono tracking-widest uppercase rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    立即加入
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
