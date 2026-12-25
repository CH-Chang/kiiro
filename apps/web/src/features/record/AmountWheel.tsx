import { Haptics } from '@capacitor/haptics';
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { isNative } from '../../platform/native-plugins.js';
import { digitAt, replaceDigit } from './amount-digits.js';

const places = ['元', '十', '百', '千', '萬', '十萬', '百萬', '千萬', '億'];
const digits = Array.from({ length: 10 }, (_, digit) => digit);
const rowHeight = 40;
const tickDuration = 10;

interface AmountWheelProps {
  amount: string;
  onChange: (update: (amount: string) => string) => void;
}

export function AmountWheel({ amount, onChange }: AmountWheelProps) {
  const count = Math.min(places.length, Math.max(5, String(Math.floor(Number(amount) || 0)).length));
  return (
    <div
      role="group"
      aria-label="滾動輸入金額"
      onPointerDown={() => (document.activeElement as HTMLElement | null)?.blur()}
      className="mt-3 flex max-w-sm gap-1"
    >
      {places
        .slice(0, count)
        .map((name, place) => (
          <Wheel
            key={name}
            name={name}
            digit={digitAt(amount, place)}
            onPick={(digit) => onChange((current) => replaceDigit(current, place, digit))}
          />
        ))
        .reverse()}
    </div>
  );
}

function Wheel({ name, digit, onPick }: { name: string; digit: number; onPick: (digit: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(0);

  useLayoutEffect(() => {
    if (digit === shown.current) return;
    shown.current = digit;
    ref.current!.scrollTop = digit * rowHeight;
  }, [digit]);

  const onScroll = () => {
    const current = Math.min(9, Math.max(0, Math.round(ref.current!.scrollTop / rowHeight)));
    if (current === shown.current) return;
    shown.current = current;
    if (isNative) void Haptics.vibrate({ duration: tickDuration });
    onPick(current);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    onPick((digit + step + 10) % 10);
  };

  return (
    <div className="min-w-0 flex-1 text-center">
      <div
        ref={ref}
        role="spinbutton"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={9}
        aria-valuenow={digit}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="wheel h-[120px] snap-y snap-mandatory overflow-y-auto overscroll-contain bg-sunken py-[40px]"
      >
        {digits.map((value) => (
          <div
            key={value}
            aria-hidden
            onClick={() => onPick(value)}
            className={`flex h-[40px] cursor-pointer snap-center items-center justify-center font-figure text-2xl transition-colors ${value === digit ? 'font-bold' : 'text-muted'}`}
          >
            {value}
          </div>
        ))}
      </div>
      <span aria-hidden className="text-xs text-muted">
        {name}
      </span>
    </div>
  );
}
