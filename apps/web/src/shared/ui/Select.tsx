import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown } from './icons.js';
import { Popover } from './Popover.js';

export interface SelectOption<Value extends string = string> {
  value: Value;
  label: string;
  icon?: ReactNode;
}

export interface SelectProps<Value extends string> {
  options: readonly SelectOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  id?: string;
  'aria-label'?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const typeaheadDelay = 600;
const optionHeight = 44;

export function Select<Value extends string>({
  options,
  value,
  onChange,
  placeholder = '請選擇',
  className = 'w-full',
  ...trigger
}: SelectProps<Value>) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (open) panelRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const changeOpen = (next: boolean) => {
    if (next && !open) setActive(Math.max(selected, 0));
    setOpen(next);
  };

  const show = () => {
    panelRef.current?.showPopover();
    changeOpen(true);
  };

  const hide = () => {
    panelRef.current?.hidePopover();
    changeOpen(false);
  };

  const choose = (index: number) => {
    const option = options[index];
    hide();
    if (option && option.value !== value) onChange(option.value);
  };

  const search = (key: string) => {
    const now = Date.now();
    const text = (now - typed.current.at < typeaheadDelay ? typed.current.text : '') + key.toLowerCase();
    typed.current = { text, at: now };
    const found = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
    if (found >= 0) setActive(found);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, options.length - 1),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: options.length - 1,
    };
    if (!open) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      show();
    } else if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Tab') {
      hide();
    } else if (event.key.length === 1) {
      search(event.key);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        popoverTarget={listId}
        onKeyDown={onKeyDown}
        className={`control flex items-center justify-between gap-2 text-left ${className}`}
        {...trigger}
      >
        <span className={`flex min-w-0 items-center gap-2 ${selected < 0 ? 'text-muted' : ''}`}>
          {options[selected]?.icon}
          <span className="truncate">{options[selected]?.label ?? placeholder}</span>
        </span>
        <ChevronDown size={15} aria-hidden className={`shrink-0 text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <Popover
        id={listId}
        role="listbox"
        panelRef={panelRef}
        triggerRef={triggerRef}
        open={open}
        onOpenChange={changeOpen}
        height={Math.min(320, options.length * optionHeight + 10)}
        className="overflow-y-auto p-1"
      >
        {open &&
          options.map((option, index) => (
            <div
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === selected}
              data-active={index === active || undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
              className="flex min-h-9 cursor-pointer items-center justify-between gap-4 rounded-md px-2.5 text-sm transition-colors data-[active]:bg-sunken aria-selected:font-medium pointer-coarse:min-h-11"
            >
              <span className="flex min-w-0 items-center gap-2">
                {option.icon}
                <span className="truncate">{option.label}</span>
              </span>
              {index === selected && <Check size={14} aria-hidden className="shrink-0" />}
            </div>
          ))}
      </Popover>
    </>
  );
}
