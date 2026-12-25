import { useEffect, type HTMLAttributes, type RefObject } from 'react';

const gap = 6;
const margin = 8;

function place(panel: HTMLElement, trigger: HTMLElement, height: number) {
  const { left, top, bottom, width } = trigger.getBoundingClientRect();
  const below = innerHeight - bottom - gap - margin;
  const above = top - gap - margin;
  const upward = below < height && above > below;
  Object.assign(panel.style, {
    top: upward ? 'auto' : `${bottom + gap}px`,
    bottom: upward ? `${innerHeight - top + gap}px` : 'auto',
    minWidth: `${width}px`,
    maxHeight: `${Math.min(height, upward ? above : below)}px`,
    transformOrigin: upward ? 'bottom' : 'top',
  });
  const align = () => {
    panel.style.left = `${Math.max(margin, Math.min(left, innerWidth - panel.offsetWidth - margin))}px`;
  };
  panel.style.left = `${left}px`;
  requestAnimationFrame(align);
}

interface PopoverProps extends HTMLAttributes<HTMLDivElement> {
  id: string;
  panelRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  height: number;
}

export function Popover({ panelRef, triggerRef, open, onOpenChange, height, className = '', ...props }: PopoverProps) {
  useEffect(() => {
    if (!open) return;
    const close = () => panelRef.current?.hidePopover();
    const closeWithTrigger = (event: Event) => {
      if ((event.target as Node).contains(triggerRef.current)) close();
    };
    const { innerWidth: openedWidth } = window;
    const reposition = () =>
      innerWidth === openedWidth ? place(panelRef.current!, triggerRef.current!, height) : close();
    const listeners = new AbortController();
    addEventListener('scroll', closeWithTrigger, { capture: true, passive: true, signal: listeners.signal });
    addEventListener('resize', reposition, { signal: listeners.signal });
    return () => listeners.abort();
  }, [open, panelRef, triggerRef, height]);

  return (
    <div
      ref={panelRef}
      popover="auto"
      onBeforeToggle={(event) => {
        if (event.newState === 'open') place(panelRef.current!, triggerRef.current!, height);
      }}
      onToggle={(event) => onOpenChange(event.newState === 'open')}
      className={`popover ${className}`}
      {...props}
    />
  );
}
