import React, { useState, useEffect } from 'react';
import { Layers, Plus, Store, ShoppingBag, Utensils, Train, Tag, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, Channel } from '../services/api.js';

export const ChannelsPage: React.FC = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');

  useEffect(() => {
    api.getChannels().then(setChannels);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    const created = await api.createChannel(newChannelName.trim());
    setChannels([...channels, created]);
    setNewChannelName('');
    setShowModal(false);
  };

  const getIcon = (icon: string) => {
    switch (icon) {
      case 'storefront':
      case 'local_convenience_store':
        return <Store className="w-5 h-5 text-neutral-500" />;
      case 'shopping_cart':
        return <ShoppingBag className="w-5 h-5 text-neutral-500" />;
      case 'restaurant':
      case 'delivery_dining':
        return <Utensils className="w-5 h-5 text-neutral-500" />;
      case 'directions_subway':
        return <Train className="w-5 h-5 text-neutral-500" />;
      default:
        return <Tag className="w-5 h-5 text-neutral-500" />;
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* 標題與新增按鈕 (依 prototype/channels.html 設計) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <span>通路管理</span>
            <span className="text-xs font-normal text-neutral-400 font-mono hidden sm:inline">
              · 商家標籤庫
            </span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            自訂常用消費商家/通路標籤，並設定特定信用卡的限時回饋起訖區間
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>新增通路</span>
        </button>
      </div>

      {/* 通路清單卡片 (響應式 RWD 網格：手機 1~2 欄，平板 3 欄，電腦 4 欄) */}
      <div className="bg-white dark:bg-charcoal-card rounded-2xl border border-kinari-border dark:border-charcoal-border p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-3">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              已建立之常用通路清單
            </h3>
            <p className="text-[11px] text-neutral-400">
              記帳時可直接點擊帶入，自動比對雙層加碼活動
            </p>
          </div>
          <span className="text-xs text-neutral-400 font-mono">
            共 {channels.length} 個通路
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {channels.map((ch) => (
            <motion.div
              key={ch.id}
              layout
              whileHover={{ y: -2 }}
              className="p-3.5 rounded-xl bg-neutral-50/70 dark:bg-charcoal border border-kinari-border dark:border-charcoal-border flex items-center justify-between transition-all hover:border-neutral-400 shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-neutral-200/50 dark:bg-neutral-800 flex items-center justify-center shrink-0">
                  {getIcon(ch.icon)}
                </div>
                <div className="truncate">
                  <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {ch.name}
                  </div>
                  <div className="text-[10px] text-neutral-400">
                    {ch.isCustom ? '使用者自訂' : '內建常用通路'}
                  </div>
                </div>
              </div>

              {ch.isCustom && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-acid/20 text-neutral-800 dark:text-acid font-medium shrink-0">
                  自訂
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* 新增通路 Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-kinari-border dark:border-charcoal-border pb-3">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  新增消費通路
                </h3>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1.5">
                    通路名稱
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例: 全聯福利中心、屈臣氏"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-kinari-border dark:border-charcoal-border bg-neutral-50 dark:bg-charcoal text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-acid"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black font-semibold text-sm hover:opacity-90 active:scale-98 transition-all"
                  >
                    儲存通路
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
