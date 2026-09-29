import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronUp,
  ChevronDown,
  Plus,
  Edit3,
} from 'lucide-react';
import { Card } from '../../../services/api.js';
import { BankLogo } from '../../../components/BankLogo.js';
import { CardImage } from '../../../components/CardImage.js';

interface HoldingCarouselProps {
  holdings: Card[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onOpenAddHolding: () => void;
  onOpenEditHolding: (holding: Card) => void;
}

export const HoldingCarousel: React.FC<HoldingCarouselProps> = ({
  holdings,
  selectedIndex,
  onSelectIndex,
  onOpenAddHolding,
  onOpenEditHolding,
}) => {
  const isWheelingRef = useRef(false);

  const handleWheel = (e: React.WheelEvent) => {
    if (holdings.length <= 1 || isWheelingRef.current) return;
    if (Math.abs(e.deltaY) < 10) return;
    isWheelingRef.current = true;
    if (e.deltaY > 0) {
      onSelectIndex(selectedIndex < holdings.length - 1 ? selectedIndex + 1 : 0);
    } else {
      onSelectIndex(selectedIndex > 0 ? selectedIndex - 1 : holdings.length - 1);
    }
    setTimeout(() => {
      isWheelingRef.current = false;
    }, 180);
  };

  const handlePrev = () => {
    onSelectIndex(selectedIndex > 0 ? selectedIndex - 1 : holdings.length - 1);
  };

  const handleNext = () => {
    onSelectIndex(selectedIndex < holdings.length - 1 ? selectedIndex + 1 : 0);
  };

  const activeHolding = holdings[selectedIndex] || holdings[0];

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex items-center justify-between pb-3 border-b border-stone-200/80 dark:border-stone-800/80 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
            0{selectedIndex + 1} / 0{holdings.length}
          </span>
          <span className="text-[11px] text-stone-400">· 滾輪切換卡片 ⇅</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700/80 text-stone-500 hover:text-stone-900 dark:hover:text-white hover:border-[#E6F040] transition"
            title="上一張卡片"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700/80 text-stone-500 hover:text-stone-900 dark:hover:text-white hover:border-[#E6F040] transition"
            title="下一張卡片"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenAddHolding}
            className="ml-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-900 text-white dark:bg-[#E6F040] dark:text-stone-900 hover:opacity-90 transition flex items-center gap-1 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增持卡</span>
          </button>
        </div>
      </div>

      <div
        onWheel={handleWheel}
        className="relative w-full h-[400px] sm:h-[440px] flex items-center justify-center select-none overflow-hidden touch-none my-2 cursor-grab active:cursor-grabbing"
      >
        <div className="absolute -left-32 sm:-left-36 top-1/2 -translate-y-1/2 w-[380px] sm:w-[440px] h-[380px] sm:h-[440px] rounded-full border-2 border-dashed border-[#E6F040]/35 dark:border-[#E6F040]/25 pointer-events-none" />

        {holdings.map((card, idx) => {
          const offset = idx - selectedIndex;
          if (Math.abs(offset) > 2) return null;
          const isSelected = offset === 0;

          let translateY = 0;
          let translateX = 0;
          let rotate = 0;
          let scale = 1;
          let zIndex = 30;
          let opacity = 1;

          if (isSelected) {
            translateY = 0;
            translateX = 28;
            rotate = 0;
            scale = 1.05;
            zIndex = 30;
            opacity = 1;
          } else if (offset === -1) {
            translateY = -110;
            translateX = -12;
            rotate = -13;
            scale = 0.88;
            zIndex = 20;
            opacity = 0.72;
          } else if (offset === 1) {
            translateY = 110;
            translateX = -12;
            rotate = 13;
            scale = 0.88;
            zIndex = 20;
            opacity = 0.72;
          } else if (offset === -2) {
            translateY = -205;
            translateX = -55;
            rotate = -24;
            scale = 0.75;
            zIndex = 10;
            opacity = 0.38;
          } else if (offset === 2) {
            translateY = 205;
            translateX = -55;
            rotate = 24;
            scale = 0.75;
            zIndex = 10;
            opacity = 0.38;
          }

          return (
            <motion.div
              key={card.id}
              animate={{
                y: translateY,
                x: translateX,
                rotate: rotate,
                scale: scale,
                opacity: opacity,
                zIndex: zIndex,
              }}
              transition={{ type: 'spring', stiffness: 350, damping: 30 }}
              onClick={() => onSelectIndex(idx)}
              className={`absolute w-60 sm:w-68 aspect-[1.586/1] rounded-2xl cursor-pointer select-none overflow-hidden transition-all duration-300 ${
                isSelected
                  ? 'ring-2 ring-[#E6F040] shadow-[0_16px_36px_rgba(0,0,0,0.35),0_0_25px_rgba(230,240,64,0.22)]'
                  : 'hover:opacity-90 shadow-md'
              }`}
            >
              {card.imageUrl ? (
                <>
                  <CardImage
                    src={card.imageUrl}
                    alt={card.cardName}
                    spinnerSize="md"
                    hoverScale={false}
                  />
                  <div className="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                </>
              ) : (
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${
                    card.cardColor || 'from-stone-900 to-stone-700'
                  }`}
                />
              )}

              <div className="relative z-10 p-3.5 h-full flex flex-col justify-between pointer-events-none">
                <div className="flex items-center justify-between">
                  <div className="w-6 h-4.5 rounded bg-gradient-to-tr from-amber-200 to-amber-400 border border-amber-500/30 opacity-80" />
                  {card.isDiscontinued && (
                    <span className="px-1.5 py-0.5 rounded-full bg-stone-900/90 text-stone-300 border border-stone-600/70 text-[9px] font-bold shadow-xs">
                      已停發
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {activeHolding && (
        <div className="w-full bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-3 mt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BankLogo bank={activeHolding.bank} bankName={activeHolding.bankName} size="md" />
              <div>
                <span className="text-xs text-stone-500 dark:text-stone-400 font-medium block">
                  {activeHolding.bankName}
                </span>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  {activeHolding.cardName}
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenEditHolding(activeHolding)}
                className="px-3 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700/80 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition flex items-center gap-1 font-medium"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>持卡設定</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 dark:border-stone-800 text-center font-mono">
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <span className="text-[10px] text-stone-400 dark:text-stone-500 block mb-0.5 font-sans">末四碼</span>
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {activeHolding.maskedLastFour || '•••• ••••'}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <span className="text-[10px] text-stone-400 dark:text-stone-500 block mb-0.5 font-sans">到期日</span>
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {activeHolding.expiryDate || '••/••'}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <span className="text-[10px] text-stone-400 dark:text-stone-500 block mb-0.5 font-sans">結帳日</span>
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                每期 {activeHolding.billingCycleDay || 10} 日
              </span>
            </div>
          </div>

          {activeHolding.note && (
            <p className="text-xs text-stone-500 dark:text-stone-400 italic px-1">
              備註：{activeHolding.note}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
