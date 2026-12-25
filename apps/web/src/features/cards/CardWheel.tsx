import type { Card } from '@kiiro/core';
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { tick } from '../../platform/haptics.js';
import { prefersReducedMotion } from '../../shared/motion.js';
import { CardFace } from './CardFace.js';

interface CardWheelProps {
  cards: Card[];
  selectedId: string;
  lastFour: (cardId: string) => string | undefined;
  onSelect: (cardId: string) => void;
  onOpen: () => void;
}

const pairStep = 0.9;
const glide = 110;
const dragThreshold = 6;
const flickReach = 140;
const flickWindow = 80;

export function CardWheel({ cards, selectedId, lastFour, onSelect, onOpen }: CardWheelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const count = cards.length;
  const closed = count > 2;
  const step = closed ? (2 * Math.PI) / count : pairStep;
  const selected = cards.findIndex((card) => card.id === selectedId);
  const motion = useRef({ turn: selected - (count > 1 ? 1.5 : 0), target: selected, frame: 0, passed: selected, touched: false });
  const drag = useRef<{ x: number; turn: number; moved: boolean; speed: number; lastX: number; at: number } | null>(null);

  const dragged = useRef(false);

  const draw = useCallback(() => {
    const wheel = ref.current;
    if (!wheel) return;
    const { turn, passed, touched } = motion.current;
    const front = Math.round(turn);
    if (front !== passed) {
      motion.current.passed = front;
      if (touched) tick();
    }
    const radius = Math.min(wheel.clientWidth * 0.42, 430);
    wheel.style.setProperty('--angle', `${(-turn * step * 180) / Math.PI}deg`);
    wheel.querySelectorAll<HTMLElement>('[data-card]').forEach((element, index) => {
      const distance = closed ? ((((index - turn + count / 2) % count) + count) % count) - count / 2 : index - turn;
      const angle = distance * step;
      const depth = (1 - Math.cos(angle)) / 2;
      const side = Math.sin(angle);
      element.style.transform = `translate(-50%) translate(${side * radius}px, ${depth * -52}px) perspective(900px) rotateY(${side * -34}deg) scale(${1 - depth * 0.52})`;
      element.style.zIndex = String(Math.round((1 - depth) * 100));
      element.style.setProperty('--shade', String(depth * 0.75));
    });
  }, [closed, count, step]);

  const spinTo = useCallback(
    (target: number) => {
      const state = motion.current;
      state.target = target;
      cancelAnimationFrame(state.frame);
      if (prefersReducedMotion()) {
        state.turn = target;
        return draw();
      }
      let last = performance.now();
      const advance = (now: number) => {
        state.turn += (state.target - state.turn) * (1 - Math.exp(-Math.max(0, now - last) / glide));
        last = now;
        if (Math.abs(state.target - state.turn) < 0.002) state.turn = state.target;
        else state.frame = requestAnimationFrame(advance);
        draw();
      };
      state.frame = requestAnimationFrame(advance);
    },
    [draw],
  );

  const settle = (target: number) => {
    motion.current.touched = true;
    const next = closed ? target : Math.min(count - 1, Math.max(0, target));
    const card = cards[((next % count) + count) % count];
    spinTo(next);
    if (card.id !== selectedId) onSelect(card.id);
    return card.id;
  };

  useEffect(() => {
    const state = motion.current;
    const laps = closed ? Math.round((state.target - selected) / count) * count : 0;
    spinTo(selected + laps);
    return () => cancelAnimationFrame(state.frame);
  }, [selected, count, closed, spinTo]);

  useEffect(() => {
    const observer = new ResizeObserver(draw);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [draw]);

  const onPointerDown = (event: PointerEvent) => {
    dragged.current = false;
    if (event.button || count < 2) return;
    drag.current = { x: event.clientX, turn: motion.current.turn, moved: false, speed: 0, lastX: event.clientX, at: event.timeStamp };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state) return;
    if (!event.buttons) {
      drag.current = null;
      return;
    }
    const width = event.currentTarget.clientWidth;
    if (!state.moved) {
      if (Math.abs(event.clientX - state.x) < dragThreshold) return;
      state.moved = true;
      motion.current.touched = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      cancelAnimationFrame(motion.current.frame);
    }
    const perCard = Math.min(width * 0.42, 430) * Math.min(step, pairStep);
    const elapsed = Math.max(1, event.timeStamp - state.at);
    state.speed = (state.lastX - event.clientX) / perCard / elapsed;
    state.lastX = event.clientX;
    state.at = event.timeStamp;
    motion.current.turn = state.turn + (state.x - event.clientX) / perCard;
    draw();
  };

  const onPointerEnd = (event: PointerEvent) => {
    const state = drag.current;
    drag.current = null;
    if (!state?.moved) return;
    const flick = event.timeStamp - state.at < flickWindow ? state.speed * flickReach : 0;
    settle(Math.round(motion.current.turn + Math.min(1, Math.max(-1, flick))));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const id = settle(motion.current.target + offset);
    event.currentTarget.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)?.focus();
  };

  return (
    <div
      ref={ref}
      role="group"
      aria-label="挑選卡片"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
      className="relative -mx-4 h-[calc(var(--card)/1.586+6.5rem)] touch-pan-y select-none overflow-hidden [--card:min(62vw,19rem)] sm:-mx-6 lg:-mx-8"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[calc(var(--card)/1.586-2.5rem)] h-28 w-[min(84%,54rem)] -translate-x-1/2"
      >
        <div className="absolute left-0 top-1/2 aspect-square w-full transform-[translateY(-50%)_rotateX(80deg)]">
          <div className="wheel-track size-full rounded-full transform-[rotate(var(--angle))]" />
        </div>
      </div>
      {cards.map((card, index) => (
        <button
          key={card.id}
          type="button"
          data-card={card.id}
          aria-label={`${card.id === selectedId ? '編輯 ' : ''}${card.bankName} ${card.name}`}
          aria-pressed={card.id === selectedId}
          tabIndex={card.id === selectedId ? 0 : -1}
          draggable={false}
          onClick={(event) => {
            if (dragged.current && event.detail) return;
            if (card.id === selectedId) return onOpen();
            const { target } = motion.current;
            const laps = closed ? Math.round((target - index) / count) * count : 0;
            settle(index + laps);
          }}
          className="absolute left-1/2 top-14 w-(--card) cursor-grab text-left active:cursor-grabbing"
        >
          <CardFace {...card} lastFour={lastFour(card.id)}>
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-paper opacity-(--shade)" />
          </CardFace>
        </button>
      ))}
      <span aria-hidden className="absolute bottom-1 left-1/2 h-1 w-10 -translate-x-1/2 bg-marker" />
    </div>
  );
}
