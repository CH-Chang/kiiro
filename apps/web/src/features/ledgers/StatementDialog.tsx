import { periodRange, todayInTaipei, type LedgerEntry, type LedgerView } from '@kiiro/core';
import { Download, ListX, Printer } from '../../shared/ui/icons.js';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { isNative } from '../../platform/native-plugins.js';
import { saveCsv } from '../../platform/save-file.js';
import { formatAmount } from '../../shared/format.js';
import { useAction, useEntries } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { EntryList } from '../../shared/ui/EntryList.js';
import { EmptyState, ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { SelectField } from '../../shared/ui/Field.js';
import { useSignedIn } from '../../stores/session.js';
import { recentPeriods, toCsv } from './statement.js';

const allTime = 'all';

export function StatementDialog({ ledger, onClose }: { ledger: LedgerView; onClose: () => void }) {
  const periods = recentPeriods(todayInTaipei(), ledger.statementDay);
  const [period, setPeriod] = useState(periods[0]);
  const query = useEntries(ledger.id, period === allTime ? undefined : periodRange(period, ledger.statementDay));

  return (
    <Dialog title={`${ledger.name} 報表`} wide onClose={onClose}>
      <div className="space-y-5">
        <SelectField
          label="期間"
          options={[
            ...periods.map((key) => {
              const { from, to } = periodRange(key, ledger.statementDay);
              return { value: key, label: `${from} 至 ${to}` };
            }),
            { value: allTime, label: '全部' },
          ]}
          value={period}
          onChange={setPeriod}
        />
        <QueryView query={query}>
          {(entries) => <Statement ledger={ledger} period={period} entries={entries} />}
        </QueryView>
      </div>
    </Dialog>
  );
}

function Statement({ ledger, period, entries }: { ledger: LedgerView; period: string; entries: LedgerEntry[] }) {
  const { user } = useSignedIn();
  const detaching = useAction((api, id: string) => api.transactions.removeFromLedger(ledger.id, id));
  const exporting = useMutation({ mutationFn: () => saveCsv(`${ledger.name}-${period}.csv`, toCsv(entries)) });
  const totals = [
    ['原價', entries.reduce((sum, entry) => sum + entry.amount, 0)],
    ['回饋', entries.reduce((sum, entry) => sum + entry.reward, 0)],
    ['實付', entries.reduce((sum, entry) => sum + entry.net, 0)],
  ] as const;

  if (!entries.length) return <EmptyState title="這段期間沒有支出" />;
  return (
    <>
      <dl className="grid grid-cols-3 gap-3">
        {totals.map(([label, total]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="truncate text-lg font-bold sm:text-2xl">${formatAmount(total)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => exporting.mutate()} busy={exporting.isPending}>
          <Download size={16} aria-hidden />
          匯出 CSV
        </Button>
        {!isNative && (
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden />
            列印
          </Button>
        )}
      </div>
      <ErrorNote error={detaching.error} />
      <EntryList
        entries={entries}
        showDate
        action={(entry) =>
          ledger.role === 'owner' &&
          entry.userId !== user.id && (
            <IconButton
              label={`將 ${entry.note || entry.channelName} 移出帳本`}
              disabled={detaching.isPending}
              onClick={() => detaching.mutate(entry.id)}
            >
              <ListX size={18} />
            </IconButton>
          )
        }
      />
    </>
  );
}
