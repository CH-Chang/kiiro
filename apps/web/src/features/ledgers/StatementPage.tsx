import { ledgerPeriodRange, todayInTaipei, type LedgerEntry, type LedgerView } from '@kiiro/core';
import { useMutation } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { isNative } from '../../platform/native-plugins.js';
import { saveCsv } from '../../platform/save-file.js';
import { formatAmount } from '../../shared/format.js';
import { useAction, useCategories, useCurrentLedger, useEntries, useLedgers, useMembers } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { EntryList } from '../../shared/ui/EntryList.js';
import { EmptyState, ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { SelectField } from '../../shared/ui/Field.js';
import { Download, ListX, Printer } from '../../shared/ui/icons.js';
import { Page, Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { EarlyClosing } from './EarlyClosing.js';
import { bankOf, cardOf, recentPeriods, toCsv, toolOf, totalBy } from './statement.js';
import { TotalsPanel } from './TotalsPanel.js';

const allTime = 'all';

export function StatementPage() {
  const ledgers = useLedgers();
  const ledger = useCurrentLedger();
  return <QueryView query={ledgers}>{() => ledger && <LedgerStatement key={ledger.id} ledger={ledger} />}</QueryView>;
}

function LedgerStatement({ ledger }: { ledger: LedgerView }) {
  const periods = recentPeriods(todayInTaipei(), ledger);
  const [period, setPeriod] = useState(periods[0]);
  const options = [
    ...periods.map((key) => {
      const { from, to } = ledgerPeriodRange(key, ledger);
      return { value: key, label: `${from} 至 ${to}` };
    }),
    { value: allTime, label: '全部' },
  ];
  const query = useEntries(ledger.id, period === allTime ? undefined : ledgerPeriodRange(period, ledger));

  return (
    <div data-print>
      <Page title={`${ledger.name} 報表`}>
        <div className="max-w-sm print:hidden">
          <SelectField label="期間" options={options} value={period} onChange={setPeriod} />
        </div>
        <p className="hidden print:block">期間:{options.find(({ value }) => value === period)?.label}</p>
        {period !== allTime && <EarlyClosing key={period} ledger={ledger} period={period} />}
        <QueryView query={query}>{(entries) => <Statement ledger={ledger} period={period} entries={entries} />}</QueryView>
      </Page>
    </div>
  );
}

function Statement({ ledger, period, entries }: { ledger: LedgerView; period: string; entries: LedgerEntry[] }) {
  const { user } = useSignedIn();
  const { data: categories } = useCategories();
  const { data: members } = useMembers(ledger.id);
  const detaching = useAction((api, id: string) => api.transactions.removeFromLedger(ledger.id, id));
  const exporting = useMutation({ mutationFn: () => saveCsv(`${ledger.name}-${period}.csv`, toCsv(entries)) });

  const groups = useMemo(() => {
    const categoryNames = new Map(categories?.map(({ id, name }) => [id, name]));
    const memberNames = new Map(members?.map(({ userId, name }) => [userId, name]));
    const nameOf = (userId: string) => memberNames.get(userId) ?? '已離開的成員';
    return [
      { title: '依銀行', totals: totalBy(entries, bankOf) },
      {
        title: '依卡片',
        totals: totalBy(entries, (entry) => {
          const group = cardOf(entry);
          return ledger.shared && entry.card ? { ...group, detail: `${group.detail} · ${nameOf(entry.userId)}` } : group;
        }),
      },
      { title: '依付款方式', totals: totalBy(entries, toolOf) },
      {
        title: '依類別',
        totals: totalBy(entries, ({ categoryId }) => {
          const name = categoryNames.get(categoryId ?? '') ?? (categoryId ? '其他類別' : '未分類');
          return { key: name, name };
        }),
      },
      ...(ledger.shared
        ? [{ title: '依成員', totals: totalBy(entries, ({ userId }) => ({ key: userId, name: nameOf(userId) })) }]
        : []),
    ];
  }, [entries, categories, members, ledger.shared]);

  if (!entries.length) return <EmptyState title="這段期間沒有支出" />;

  const sumOf = (field: 'amount' | 'reward' | 'net') => entries.reduce((sum, entry) => sum + entry[field], 0);
  const summary = [
    ['原價', sumOf('amount')],
    ...(ledger.ignoreRewards ? [] : [['回饋', sumOf('reward')] as const]),
    ['實付', sumOf('net')],
  ] as const;
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <dl className={`grid max-w-xl gap-3 ${ledger.ignoreRewards ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {summary.map(([label, total]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="truncate text-lg font-bold sm:text-2xl">${formatAmount(total)}</dd>
            </div>
          ))}
        </dl>
        {ledger.ignoreRewards ? (
          <p className="text-xs text-muted">此帳本已關閉回饋顯示,報表不扣除回饋。</p>
        ) : (
          ledger.ignoredRules.length > 0 && (
            <p className="text-xs text-muted">此帳本已自訂忽略部分卡片或規則的回饋。</p>
          )
        )}
      </div>
      <div className="grid gap-x-11 gap-y-8 md:grid-cols-2">
        {groups.map(({ title, totals }) => (
          <TotalsPanel key={title} title={title} totals={totals} />
        ))}
      </div>
      <Panel
        title={`明細 ${entries.length} 筆`}
        action={
          <div className="flex gap-2">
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
        }
      >
        <ErrorNote error={detaching.error ?? exporting.error} />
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
      </Panel>
    </div>
  );
}
