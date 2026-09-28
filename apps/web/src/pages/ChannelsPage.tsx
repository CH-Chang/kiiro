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
    <div className="pb-24 pt-4 px-4 max-w-2xl mx-auto space-y-6">
      {/* 標題與新增按鈕 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">通路管理</h2>
          <p className="text-xs text-neutral-400 mt-0.5">自訂常用消費情境，支援檔期回饋自動對齊</p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-acid dark:text-black text-xs font-semibold shadow hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          新增通路
        </button>
      </div>

      {/* 通路清單卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {channels.map((ch) => (
          <motion.div
            key={ch.id}
            whileHover={{ y: -2 }}
            className="p-4 rounded-2xl bg-white dark:bg-charcoal-card border border-kinari-border dark:border-charcoal-border shadow-sm flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-charcoal flex items-center justify-center">
                {getIcon(ch.icon)}
              </div>
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {ch.name}
                </div>
                <div className="text-[11px] text-neutral-400">
                  {ch.isCustom ? '使用者自訂通路' : '內建常用通路'}
                </div>
              </div>
            </div>

            {ch.isCustom && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-acid/20 text-neutral-800 dark:text-acid font-medium">
                自訂
              </span>
            )}
          </motion.div>
        ))}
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
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">新增消費通路</h3>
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
                  <label className="block text-xs font-medium text-neutral-500 mb-1.5">通路名稱</label>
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
