import { addDays, weekdayOf, type IsoDate, type PlanSwitch } from '@kiiro/core';
import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { formatDay } from '../../shared/format.js';
import { monthRange, weekdays } from '../../shared/months.js';
import { paintPlan, planOn, startPlan } from './plan-switches.js';

const fills = [
  'bg-marker text-[#191a1c]',
  'bg-ink text-paper',
  'bg-ink/15',
  'bg-marker/35',
  'bg-ink/55 text-paper',
  'bg-[repeating-linear-gradient(135deg,rgb(var(--ink)/0.22)_0_3px,transparent_3px_8px)]',
];

interface PlanCalendarProps {
  plans: string[];
  switches: PlanSwitch[];
  month: string;
  today: IsoDate;
  onChange: (planSwitches: PlanSwitch[], from: IsoDate) => void;
}

export function PlanCalendar({ plans, switches, month, today, onChange }: PlanCalendarProps) {
  const [brush, setBrush] = useState(() => plans.find((plan) => plan !== planOn(switches, today)) ?? plans[0]);
  const [range, setRange] = useState<{ start: IsoDate; end: IsoDate } | null>(null);
  const dragged = useRef(false);
  const { from: first, to: last } = monthRange(month);
  const days = Array.from({ length: Number(last.slice(8)) }, (_, index) => addDays(first, index));
  const [from, to] = range ? [range.start, range.end].sort() : [];
  const shown = from && to && from !== to ? paintPlan(switches, brush, from, to) : switches;

  const dayAt = ({ clientX, clientY }: PointerEvent) =>
    document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-day]')?.dataset.day;

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const day = dayAt(event);
    dragged.current = false;
    if (event.button || !day) return;
    setRange({ start: day, end: day });
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!event.buttons) return setRange(null);
    const day = range && dayAt(event);
    if (!day || day === range.end) return;
    dragged.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setRange({ ...range, end: day });
  };
  const onPointerUp = () => {
    if (from && to && from !== to) onChange(paintPlan(switches, brush, from, to), from);
    setRange(null);
  };
  const onDayClick = (event: MouseEvent, day: IsoDate) => {
    if (!event.detail || !dragged.current) onChange(startPlan(switches, brush, day), day);
  };

  return (
    <div className="space-y-4">
      <div role="group" aria-label="要使用的方案" className="flex flex-wrap gap-2">
        {plans.map((plan, index) => (
          <button
            key={plan}
            type="button"
            aria-pressed={plan === brush}
            onClick={() => setBrush(plan)}
            className="press inline-flex min-h-11 items-center gap-2 border border-line px-3 text-sm aria-pressed:border-ink aria-pressed:font-bold aria-pressed:shadow-[inset_0_0_0_1px_rgb(var(--ink))]"
          >
            <span aria-hidden className={`size-4 border border-ink/20 ${fills[index % fills.length]}`} />
            {plan}
          </button>
        ))}
      </div>
      <div className="max-w-md">
        <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-xs text-muted">
          {weekdays.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setRange(null)}
          className="grid touch-pan-y select-none grid-cols-7 gap-y-1"
        >
          {days.map((day, index) => {
            const plan = planOn(shown, day);
            const starts = plan !== planOn(shown, addDays(day, -1));
            const ends = plan !== planOn(shown, addDays(day, 1));
            return (
              <button
                key={day}
                type="button"
                data-day={day}
                aria-label={`${formatDay(day)} ${plan ?? '還沒選方案'}`}
                aria-current={day === today ? 'date' : undefined}
                onClick={(event) => onDayClick(event, day)}
                style={index ? undefined : { gridColumnStart: weekdayOf(day) + 1 }}
                className={`h-11 font-figure text-base transition-colors aria-[current]:font-bold aria-[current]:underline aria-[current]:underline-offset-4 ${plan ? fills[plans.indexOf(plan) % fills.length] : 'text-muted'} ${starts ? 'rounded-l-lg' : ''} ${ends ? 'rounded-r-lg' : ''}`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-muted">先選方案,再到日期上左右拖曳,只改那段期間;點一天則從那天起改用。</p>
    </div>
  );
}
