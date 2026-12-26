import { useEffect, useRef, type CSSProperties } from 'react';
import { formatAmount, formatCompact, formatDay } from '../../shared/format.js';
import { prefersReducedMotion } from '../../shared/motion.js';
import { weekdayOf, weekdays } from '../../shared/months.js';

export interface DayTotal {
  net: number;
  reward: number;
}

interface MonthSkylineProps {
  dates: string[];
  days: Map<string, DayTotal>;
  today: string;
  selected: string;
  showRewards?: boolean;
  onSelect: (date: string) => void;
}

export function MonthSkyline({ dates, days, today, selected, showRewards = true, onSelect }: MonthSkylineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const highest = Math.max(1, ...[...days.values()].map((day) => day.net));

  useEffect(() => {
    const track = ref.current!;
    const day = track.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!day) return;
    track.scrollTo({
      left: day.offsetLeft - (track.clientWidth - day.clientWidth) / 2,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, [selected]);

  return (
    <div>
      <div ref={ref} className="relative -mx-4 flex snap-x overflow-x-auto overscroll-x-contain px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {dates.map((date, index) => {
          const day = days.get(date);
          const weekday = weekdayOf(date);
          const pressed = date === selected;
          const summary = day
            ? `,實付 ${formatAmount(day.net)} 元${showRewards ? `,省下 ${formatAmount(day.reward)} 元` : ''}`
            : '';
          return (
            <button
              key={date}
              type="button"
              aria-label={`${formatDay(date)}${summary}`}
              aria-pressed={pressed}
              aria-current={date === today ? 'date' : undefined}
              onClick={() => onSelect(date)}
              style={{ '--index': index } as CSSProperties}
              className={`day group relative isolate flex shrink-0 grow basis-11 snap-center flex-col items-center pb-1.5 lg:basis-0 ${pressed ? 'text-[#191a1c]' : ''}`}
            >
              <span
                className={`flex h-44 w-full flex-col items-center justify-end border-b border-ink pt-5 text-ink lg:h-56 ${weekday === 0 ? 'shadow-[inset_1px_0_0_rgb(var(--line))]' : ''}`}
              >
                {day && (
                  <>
                    <span className="font-figure text-xs font-bold">{formatCompact(day.net)}</span>
                    <span
                      className="bar relative block w-3/5 max-w-7 bg-ink transition-[width] duration-300 group-hover:w-[86%] group-aria-pressed:w-[86%]"
                      style={{ height: `${Math.max(2, (day.net / highest) * 86)}%` }}
                    >
                      {showRewards && day.reward > 0 && (
                        <span
                          className="absolute inset-x-0 top-0 min-h-[3px] bg-marker"
                          style={{ height: `${Math.min(100, (day.reward / (day.net + day.reward)) * 100)}%` }}
                        />
                      )}
                    </span>
                  </>
                )}
              </span>
              <span
                className={`relative mt-1 font-figure font-bold ${date === today ? 'underline decoration-2 underline-offset-2' : ''} ${!pressed && weekday % 6 === 0 ? 'text-danger' : ''}`}
              >
                {index + 1}
              </span>
              <span className={`relative text-xs ${pressed ? '' : weekday % 6 === 0 ? 'text-danger' : 'text-muted'}`}>
                {weekdays[weekday]}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        <span className="size-2.5 bg-ink" />
        實付
        {showRewards && (
          <>
            <span className="ml-3 size-2.5 bg-marker" />
            省下的部分
          </>
        )}
      </p>
    </div>
  );
}
