import type { LedgerEntry } from '@kiiro/core';
import type { ReactNode } from 'react';
import { formatAmount } from '../format.js';

interface EntryListProps {
  entries: LedgerEntry[];
  action?: (entry: LedgerEntry) => ReactNode;
  showDate?: boolean;
}

export const EntryList = ({ entries, action, showDate }: EntryListProps) => (
  <ul className="rise divide-y divide-line">
    {entries.map((entry) => (
      <li key={entry.id} className="-mx-2 flex items-center gap-2 px-2 py-2.5 transition-colors hover:bg-ink/5">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{entry.note || entry.channelName}</p>
          <p className="truncate text-sm text-muted">
            {[showDate && entry.date.slice(5).replace('-', '/'), entry.note && entry.channelName, entry.paymentName]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-figure text-lg font-bold">${formatAmount(entry.net)}</p>
          {entry.reward > 0 && <p className="text-sm"><span className="marked">省 {formatAmount(entry.reward)}</span></p>}
        </div>
        {action?.(entry)}
      </li>
    ))}
  </ul>
);
