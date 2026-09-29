import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  AlertCircle,
  Settings,
} from 'lucide-react';
import { Channel, ChannelCategory, api } from '../../../services/api.js';
import {
  BUILTIN_ICONS,
  getCategoryIconComponent,
  isCustomImageIcon,
  processImageFile,
} from './channelConstants.js';

interface ChannelModalProps {
  isOpen: boolean;
  mode: 'CREATE' | 'EDIT';
  targetChannel?: Channel | null;
  categories: ChannelCategory[];
  onClose: () => void;
  onSuccess: (message: string, channel: Channel) => void;
  onOpenCategoryManager: () => void;
}

export const ChannelModal: React.FC<ChannelModalProps> = ({
  isOpen,
  mode,
  targetChannel,
  categories,
  onClose,
  onSuccess,
  onOpenCategoryManager,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [iconMode, setIconMode] = useState<'BUILTIN' | 'CUSTOM'>('BUILTIN');
  const [builtinIcon, setBuiltinIcon] = useState('tag');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customFilePreview, setCustomFilePreview] = useState<string | null>(null);
  const [urlTestError, setUrlTestError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setUrlTestError(false);

    if (mode === 'EDIT' && targetChannel) {
      setName(targetChannel.name);
      setCategory(targetChannel.category || 'GENERAL');

      const iconVal = targetChannel.icon || 'tag';
      if (isCustomImageIcon(iconVal)) {
        setIconMode('CUSTOM');
        if (iconVal.startsWith('http')) {
          setCustomUrlInput(iconVal);
          setCustomFilePreview(null);
        } else {
          setCustomUrlInput('');
          setCustomFilePreview(iconVal);
        }
      } else {
        setIconMode('BUILTIN');
        setBuiltinIcon(iconVal);
        setCustomUrlInput('');
        setCustomFilePreview(null);
      }
    } else {
      setName('');
      setCategory(categories[0]?.code || 'GENERAL');
      setIconMode('BUILTIN');
      setBuiltinIcon('tag');
      setCustomUrlInput('');
      setCustomFilePreview(null);
    }
  }, [isOpen, mode, targetChannel, categories]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setErrorMessage('僅支援 JPG、PNG 或 SVG 圖檔格式');
      return;
    }

    try {
      const dataUrl = await processImageFile(file);
      setCustomFilePreview(dataUrl);
      setCustomUrlInput('');
      setUrlTestError(false);
    } catch {
      setErrorMessage('圖片讀取失敗，請重新選取');
    }
  };

  const getFinalIconValue = (): string => {
    if (iconMode === 'CUSTOM') {
      if (customFilePreview) return customFilePreview;
      if (customUrlInput.trim()) return customUrlInput.trim();
    }
    return builtinIcon || 'tag';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const finalIcon = getFinalIconValue();
      if (mode === 'CREATE') {
        const created = await api.createChannel(name.trim(), finalIcon, category);
        onSuccess(`已成功新增「${created.name}」`, created);
      } else if (targetChannel) {
        const updated = await api.updateChannel(targetChannel.id, {
          name: name.trim(),
          icon: finalIcon,
          category,
        });
        onSuccess(`已更新通路「${updated.name}」`, updated);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || (mode === 'CREATE' ? '新增通路失敗' : '更新通路失敗'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="w-full max-w-lg bg-white dark:bg-stone-850 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E6F040]" />
              <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                {mode === 'CREATE' ? '新增消費通路' : '編輯通路屬性'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMessage && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-800">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                通路名稱
              </label>
              <input
                type="text"
                required
                placeholder="例: 全聯福利中心、Starbucks、UberEats"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-800/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-[#E6F040]/30 focus:border-[#E6F040] transition"
              />
            </div>

            {/* 消費類別選取 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  所屬生活消費類別
                </label>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCategoryManager();
                  }}
                  className="text-[11px] text-stone-400 hover:text-stone-700 dark:hover:text-[#E6F040] flex items-center gap-1 transition"
                >
                  <Settings className="w-3 h-3" />
                  <span>編修類別庫</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-1 bg-stone-50/60 dark:bg-stone-800/30 rounded-xl border border-stone-200/60 dark:border-stone-800/60">
                {categories.map((cat) => {
                  const Icon = getCategoryIconComponent(cat.icon);
                  const isSelected = category === cat.code;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.code)}
                      className={`flex items-center gap-2 p-2 rounded-xl text-xs text-left transition-all border ${
                        isSelected
                          ? 'bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 border-stone-900 dark:border-[#E6F040] font-semibold'
                          : 'bg-white dark:bg-stone-800/70 text-stone-600 dark:text-stone-400 border-stone-200/70 dark:border-stone-700/60 hover:border-stone-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 圖示模式切換 Tabs */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-stone-600 dark:text-stone-400">
                  通路 Icon 圖示
                </label>
                <div className="inline-flex p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setIconMode('BUILTIN')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      iconMode === 'BUILTIN'
                        ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-2xs font-medium'
                        : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    精選內建庫
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconMode('CUSTOM')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      iconMode === 'CUSTOM'
                        ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-2xs font-medium'
                        : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    自訂上傳 / 網址
                  </button>
                </div>
              </div>

              {iconMode === 'BUILTIN' ? (
                <div className="space-y-2.5 bg-stone-50/70 dark:bg-stone-800/40 p-3 rounded-2xl border border-stone-200/70 dark:border-stone-800 max-h-52 overflow-y-auto">
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {BUILTIN_ICONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = builtinIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setBuiltinIcon(item.id);
                            setCategory(item.category);
                          }}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                            isSelected
                              ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-[#E6F040] shadow-xs border border-[#E6F040]'
                              : 'text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-white/50 dark:hover:bg-stone-800'
                          }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.8]" />
                          <span className="text-[10px] mt-1 scale-90 whitespace-nowrap">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 bg-stone-50/70 dark:bg-stone-800/40 p-3.5 rounded-2xl border border-stone-200/70 dark:border-stone-800">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                      {customFilePreview ? (
                        <img
                          src={customFilePreview}
                          alt="預覽"
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : customUrlInput.trim() ? (
                        <img
                          src={customUrlInput.trim()}
                          alt="預覽"
                          onError={() => setUrlTestError(true)}
                          onLoad={() => setUrlTestError(false)}
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-stone-300 dark:text-stone-600" />
                      )}
                    </div>

                    <div className="flex-1 space-y-1">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/png,image/jpeg,image/svg+xml"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-100 border border-stone-200 dark:border-stone-700 text-xs font-medium transition-colors shadow-2xs cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>上傳圖片檔案 (JPG / PNG / SVG)</span>
                      </button>
                      <p className="text-[10px] text-stone-400">
                        支援高解析度 SVG、PNG 透明背景或清晰商標
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="relative">
                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
                      <input
                        type="url"
                        placeholder="或是貼上圖片公開網址 (https://...)"
                        value={customUrlInput}
                        onChange={(e) => {
                          setCustomUrlInput(e.target.value);
                          setCustomFilePreview(null);
                          setUrlTestError(false);
                        }}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#E6F040]"
                      />
                    </div>
                    {urlTestError && customUrlInput && (
                      <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        <span>圖片網址無法載入，請確認網址格式或 CORS 權限</span>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 dark:bg-[#E6F040] dark:text-stone-900 font-semibold text-xs disabled:opacity-50 transition-all shadow-xs"
              >
                {isSubmitting ? '儲存中...' : mode === 'CREATE' ? '確認新增' : '儲存變更'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
