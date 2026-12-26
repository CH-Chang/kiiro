import { formatAmount } from '../../shared/format.js';
import { Panel } from '../../shared/ui/Page.js';
import { BankLogo } from '../cards/BankLogo.js';
import type { GroupTotal } from './statement.js';

export function TotalsPanel({ title, totals }: { title: string; totals: GroupTotal[] }) {
  const sum = totals.reduce((value, total) => value + total.amount, 0);
  return (
    <Panel title={title}>
      <ul className="rise divide-y divide-line">
        {totals.map(({ key, name, bankCode, detail, count, amount, reward, net }) => (
          <li key={key} className="py-2.5">
            <div className="flex items-center gap-2">
              {bankCode && <BankLogo code={bankCode} />}
              <span className="min-w-0 truncate font-medium">{name}</span>
              <span className="ml-auto shrink-0 text-xs text-muted">
                實付 <span className="font-figure text-lg font-bold text-ink">${formatAmount(net)}</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-line">
              <div className="grow h-full bg-ink" style={{ width: `${(amount / sum) * 100}%` }} />
            </div>
            <p className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-muted">
              <span className="max-w-full truncate">{[detail, `${count} 筆`].filter(Boolean).join(' · ')}</span>
              <span className="ml-auto">
                原價 ${formatAmount(amount)}
                {reward > 0 && ` · 省 ${formatAmount(reward)} · ${((reward / amount) * 100).toFixed(1)}%`}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
