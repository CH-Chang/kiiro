import { formatAmount } from '../../shared/format.js';
import { Panel } from '../../shared/ui/Page.js';
import { BankLogo } from '../cards/BankLogo.js';
import type { GroupTotal } from './statement.js';

export function TotalsPanel({ title, totals }: { title: string; totals: GroupTotal[] }) {
  const sum = totals.reduce((value, total) => value + total.amount, 0);
  return (
    <Panel title={title}>
      <ul className="rise divide-y divide-line">
        {totals.map(({ key, name, bankCode, detail, count, amount, reward }) => (
          <li key={key} className="py-2.5">
            <div className="flex items-center gap-2">
              {bankCode && <BankLogo code={bankCode} />}
              <span className="min-w-0 truncate font-medium">{name}</span>
              <span className="ml-auto shrink-0 font-figure text-lg font-bold">${formatAmount(amount)}</span>
            </div>
            <div className="mt-1 h-1.5 bg-line">
              <div className="grow h-full bg-ink" style={{ width: `${(amount / sum) * 100}%` }} />
            </div>
            <p className="mt-1 flex justify-between gap-3 text-xs text-muted">
              <span className="truncate">{[detail, `${count} 筆`].filter(Boolean).join(' · ')}</span>
              {reward > 0 && (
                <span className="shrink-0">
                  省 {formatAmount(reward)} · {((reward / amount) * 100).toFixed(1)}%
                </span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
