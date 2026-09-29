import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Plus, Edit3, Trash2 } from 'lucide-react';
import { Channel, ChannelCategory, api } from '../../../services/api.js';
import {
  CATEGORY_COLORS,
  getCategoryBadgeClass,
  getCategoryIconComponent,
} from './channelConstants.js';

interface CategoryManagerModalProps {
  isOpen: boolean;
  categories: ChannelCategory[];
  channels: Channel[];
  onClose: () => void;
  onCategoriesChange: (newCategories: ChannelCategory[]) => void;
  onChannelsRefresh: () => Promise<void>;
  showFeedback: (type: 'success' | 'error', text: string) => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  categories,
  channels,
  onClose,
  onCategoriesChange,
  onChannelsRefresh,
  showFeedback,
}) => {
  const [mode, setMode] = useState<'LIST' | 'CREATE' | 'EDIT'>('LIST');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [colorInput, setColorInput] = useState('stone');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleStartCreate = () => {
    setNameInput('');
    setDescInput('');
    setColorInput('stone');
    setErrorMsg(null);
    setMode('CREATE');
  };

  const handleStartEdit = (cat: ChannelCategory) => {
    setTargetId(cat.id);
    setNameInput(cat.name);
    setDescInput(cat.description || '');
    setColorInput(cat.color || 'stone');
    setErrorMsg(null);
    setMode('EDIT');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (mode === 'CREATE') {
        const created = await api.createChannelCategory({
          name: nameInput.trim(),
          description: descInput.trim(),
          color: colorInput,
        });
        onCategoriesChange([...categories, created]);
        showFeedback('success', `已新增自訂類別「${created.name}」`);
      } else if (mode === 'EDIT' && targetId) {
        const updated = await api.updateChannelCategory(targetId, {
          name: nameInput.trim(),
          description: descInput.trim(),
          color: colorInput,
        });
        onCategoriesChange(categories.map((c) => (c.id === updated.id ? updated : c)));
        showFeedback('success', `已更新類別「${updated.name}」`);
      }
      setMode('LIST');
    } catch (err: any) {
      setErrorMsg(err.message || '儲存類別失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (cat: ChannelCategory) => {
    if (cat.isSystem) {
      showFeedback('error', '系統預設類別無法刪除');
      return;
    }
    if (!window.confirm(`確定要刪除「${cat.name}」類別嗎？此類別下的通路將自動歸入日常綜合。`)) {
      return;
    }

    setIsSubmitting(true);
    try {
      await api.deleteChannelCategory(cat.id);
      onCategoriesChange(categories.filter((c) => c.id !== cat.id));
      await onChannelsRefresh();
      showFeedback('success', `已刪除類別「${cat.name}」`);
    } catch (err: any) {
      showFeedback('error', err.message || '刪除類別失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="w-full max-w-xl bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto"
        >
          {/* 頂部標題 */}
          <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#E6F040]/25 text-stone-900 dark:text-[#E6F040] flex items-center justify-center">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  生活消費類別管理
                </h3>
                <p className="text-[11px] text-stone-400 dark:text-stone-500">
                  自訂您的消費維度與生活情境，通路將依此進行歸納與篩選
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMsg}
            </div>
          )}

          {mode === 'LIST' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-stone-400 dark:text-stone-500">
                  共 {categories.length} 個消費類別
                </span>
                <button
                  type="button"
                  onClick={handleStartCreate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 text-xs font-semibold shadow-2xs transition"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>新增自訂類別</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {categories.map((cat) => {
                  const count = channels.filter(
                    (c) => (c.category || 'GENERAL') === cat.code,
                  ).length;
                  const Icon = getCategoryIconComponent(cat.icon);
                  const badgeClass = getCategoryBadgeClass(cat.color);

                  return (
                    <div
                      key={cat.id}
                      className="p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 bg-stone-50/50 dark:bg-stone-800/40 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-stone-800 flex items-center justify-center shrink-0 border border-stone-200/60 dark:border-stone-700/60">
                          <Icon className="w-4 h-4 text-stone-600 dark:text-stone-300" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                              {cat.name}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full border font-medium shrink-0 ${badgeClass}`}
                            >
                              {CATEGORY_COLORS[cat.color || 'stone']?.label || '標籤'}
                            </span>
                            {cat.isSystem ? (
                              <span className="text-[10px] font-mono text-stone-400">
                                系統預設
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                                自訂
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-400 dark:text-stone-500 mt-0.5 truncate">
                            {cat.description || '無備註說明'} · 現有 {count} 個通路
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          title="編輯類別"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-705 transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {!cat.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            title="刪除類別"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  類別名稱
                </label>
                <input
                  type="text"
                  required
                  placeholder="例: 寵物生活、健身運動、孝親家用"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  生活情境說明 (選填)
                </label>
                <input
                  type="text"
                  placeholder="例: 飼料零食、動物醫院、寵物美容"
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                />
              </div>

              {/* 主題色彩選取 */}
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  專屬主題色彩
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(CATEGORY_COLORS).map(([colorKey, cfg]) => {
                    const isSelected = colorInput === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setColorInput(colorKey)}
                        className={`flex items-center gap-2 p-2 rounded-xl text-xs border transition-all ${
                          isSelected
                            ? 'bg-white dark:bg-stone-800 border-stone-900 dark:border-[#E6F040] shadow-2xs font-semibold'
                            : 'bg-stone-50/80 dark:bg-stone-800/40 border-stone-200/70 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${cfg.dot}`} />
                        <span className="truncate">{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setMode('LIST')}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition"
                >
                  返回列表
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !nameInput.trim()}
                  className="px-5 py-2 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
                >
                  {isSubmitting ? '儲存中...' : '儲存類別'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
