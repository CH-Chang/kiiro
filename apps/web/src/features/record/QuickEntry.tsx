import { todayInTaipei } from '@kiiro/core';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { useOwnedCards, useChannels, usePaymentTools } from '../../shared/queries.js';
import { Pencil, Plus } from '../../shared/ui/icons.js';
import { parseQuickEntry } from './quick-entry.js';

export function QuickEntry() {
  const navigate = useNavigate();
  const cards = useOwnedCards();
  const channels = useChannels();
  const tools = usePaymentTools();
  const loading = cards.isPending || channels.isPending || tools.isPending;
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState<string>();

  useEffect(() => {
    if (submitted === undefined || loading) return;
    const vocabulary = { cards: cards.data ?? [], channels: channels.data ?? [], tools: tools.data ?? [] };
    setSubmitted(undefined);
    setText('');
    navigate({ to: '/record', search: parseQuickEntry(submitted, vocabulary, todayInTaipei()) });
  }, [submitted, loading, cards.data, channels.data, tools.data, navigate]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(text);
  };

  return (
    <form
      onSubmit={submit}
      className="quickbar fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line bg-surface pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-4 pr-1 pt-1 transition-shadow duration-300 focus-within:shadow-[inset_0_3px_0_rgb(var(--marker))] lg:bottom-auto lg:left-auto lg:right-8 lg:top-1.5 lg:w-72 lg:border lg:pb-1"
    >
      <Pencil size={15} aria-hidden className="shrink-0 text-muted" />
      <input
        aria-label="快速記帳"
        placeholder="輸入 185 午餐 line"
        autoComplete="off"
        enterKeyHint="go"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-11 min-w-0 flex-1 bg-transparent text-base outline-hidden placeholder:text-muted"
      />
      <button type="submit" aria-label="記一筆" className="press grid size-11 shrink-0 place-items-center bg-marker text-[#191a1c]">
        <Plus size={20} aria-hidden />
      </button>
    </form>
  );
}
