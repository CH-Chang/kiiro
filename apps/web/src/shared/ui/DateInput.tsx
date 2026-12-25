import { addDays, monthKey, todayInTaipei } from '@kiiro/core';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { monthRange, monthTitle, shiftMonth, weekdayOf, weekdays } from '../months.js';
import { Button, IconButton } from './Button.js';
import { CalendarDays, ChevronLeft, ChevronRight } from './icons.js';
import { Popover } from './Popover.js';

export interface DateInputProps {
  value: string;
  onChange: (date: string) => void;
  id?: string;
  min?: string;
  max?: string;
  clearable?: boolean;
}

const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export function DateInput({ value, onChange, id, min = '', max = '9999', clearable }: DateInputProps) {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const [open, setOpen] = useState(false);
  const today = todayInTaipei();
  const [cursor, setCursor] = useState(value || today);
  const month = monthKey(cursor);
  const { from, to } = monthRange(month);
  const dates = Array.from({ length: Number(to.slice(8)) }, (_, index) => addDays(from, index));

  useEffect(() => {
    if (open && moved.current) panelRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [open, cursor]);

  const choose = (date: string) => {
    onChange(date);
    panelRef.current?.hidePopover();
  };
  const turn = (offset: number) => {
    moved.current = false;
    setCursor(`${shiftMonth(month, offset)}-01`);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    moved.current = true;
    setCursor(addDays(cursor, step));
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        popoverTarget={panelId}
        className="control flex w-full items-center justify-between gap-2 text-left"
      >
        <span className={value ? '' : 'text-muted'}>{value ? value.replaceAll('-', ' / ') : '未設定'}</span>
        <CalendarDays size={15} aria-hidden className="shrink-0 text-muted" />
      </button>
      <Popover
        id={panelId}
        role="dialog"
        aria-label="選擇日期"
        panelRef={panelRef}
        triggerRef={triggerRef}
        open={open}
        onOpenChange={(next) => {
          moved.current = next;
          if (next) setCursor(value || today);
          setOpen(next);
        }}
        height={390}
        className="w-72 overflow-y-auto p-3"
      >
        {open && (
          <>
            <div className="flex items-center justify-between">
              <IconButton label="上個月" onClick={() => turn(-1)}>
                <ChevronLeft size={16} />
              </IconButton>
              <p aria-live="polite" className="text-sm font-medium">
                {monthTitle(month)}
              </p>
              <IconButton label="下個月" onClick={() => turn(1)}>
                <ChevronRight size={16} />
              </IconButton>
            </div>
            <div className="mt-1 grid grid-cols-7 text-center text-xs text-muted" aria-hidden>
              {weekdays.map((name) => (
                <span key={name} className="py-1.5">
                  {name}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5" onKeyDown={onKeyDown}>
              {dates.map((date, index) => (
                <button
                  key={date}
                  type="button"
                  tabIndex={date === cursor ? 0 : -1}
                  aria-label={date}
                  aria-pressed={date === value}
                  aria-current={date === today ? 'date' : undefined}
                  disabled={date < min || date > max}
                  style={index === 0 ? { gridColumnStart: weekdayOf(from) + 1 } : undefined}
                  onClick={() => choose(date)}
                  className="press grid aspect-square place-items-center rounded-md text-sm hover:bg-sunken disabled:opacity-30 aria-[current]:font-bold aria-[current]:underline aria-[current]:underline-offset-4 aria-pressed:bg-ink aria-pressed:text-paper"
                >
                  {index + 1}
                </button>
              ))}
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-2">
              {clearable ? (
                <Button variant="quiet" onClick={() => choose('')}>
                  清除
                </Button>
              ) : (
                <span />
              )}
              <Button variant="quiet" disabled={today < min || today > max} onClick={() => choose(today)}>
                今天
              </Button>
            </div>
          </>
        )}
      </Popover>
    </>
  );
}
