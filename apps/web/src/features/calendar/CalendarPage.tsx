import { addDays, monthKey, todayInTaipei, type LedgerEntry } from '@kiiro/core';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Pencil } from '../../shared/ui/icons.js';
import { useMemo, useState } from 'react';
import { formatAmount, formatDay } from '../../shared/format.js';
import { monthRange, monthTitle, shiftMonth } from '../../shared/months.js';
import { useCurrentLedger, useEntries } from '../../shared/queries.js';
import { Button, buttonClass, IconButton } from '../../shared/ui/Button.js';
import { EntryList } from '../../shared/ui/EntryList.js';
import { QueryView } from '../../shared/ui/Feedback.js';
import { FlapAmount } from '../../shared/ui/FlapAmount.js';
import { Page, Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { ExpiryNotice } from '../cards/ExpiryNotice.js';
import { RegistrationNotice } from '../registration/RegistrationNotice.js';
import { MonthSkyline, type DayTotal } from './MonthSkyline.js';

function groupByDay(entries: LedgerEntry[]) {
  const days = new Map<string, DayTotal & { entries: LedgerEntry[] }>();
  for (const entry of entries) {
    const day = days.get(entry.date) ?? { net: 0, reward: 0, entries: [] };
    day.net += entry.net;
    day.reward += entry.reward;
    day.entries.push(entry);
    days.set(entry.date, day);
  }
  return days;
}

function groupByChannel(entries: LedgerEntry[]) {
  const totals = new Map<string, number>();
  for (const { channelName, net } of entries) totals.set(channelName, (totals.get(channelName) ?? 0) + net);
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

export function CalendarPage() {
  const today = todayInTaipei();
  const [selected, setSelected] = useState(today);
  const month = monthKey(selected);
  const ledger = useCurrentLedger();
  const query = useEntries(ledger?.id, monthRange(month));

  const goTo = (target: string) => setSelected(target === monthKey(today) ? today : `${target}-01`);

  return (
    <Page
      title={monthTitle(month)}
      actions={
        <>
          <IconButton label="上個月" onClick={() => goTo(shiftMonth(month, -1))}>
            <ChevronLeft size={20} />
          </IconButton>
          <Button onClick={() => setSelected(today)}>今天</Button>
          <IconButton label="下個月" onClick={() => goTo(shiftMonth(month, 1))}>
            <ChevronRight size={20} />
          </IconButton>
        </>
      }
    >
      <ExpiryNotice />
      <RegistrationNotice />
      <QueryView query={query}>
        {(entries) => (
          <Month
            entries={entries}
            month={month}
            today={today}
            selected={selected}
            showRewards={!ledger?.ignoreRewards}
            onSelect={setSelected}
          />
        )}
      </QueryView>
    </Page>
  );
}

interface MonthProps {
  entries: LedgerEntry[];
  month: string;
  today: string;
  selected: string;
  showRewards: boolean;
  onSelect: (date: string) => void;
}

function Month({ entries, month, today, selected, showRewards, onSelect }: MonthProps) {
  const { user } = useSignedIn();
  const days = useMemo(() => groupByDay(entries), [entries]);
  const channels = useMemo(() => groupByChannel(entries), [entries]);
  const { from, to } = monthRange(month);
  const dates = Array.from({ length: Number(to.slice(8)) }, (_, index) => addDays(from, index));
  const reward = entries.reduce((sum, entry) => sum + entry.reward, 0);
  const net = entries.reduce((sum, entry) => sum + entry.net, 0);
  const current = days.get(selected);

  return (
    <div className="space-y-6">
      <dl className="flex flex-wrap gap-x-10 gap-y-3 [&_dd]:text-3xl [&_dd]:font-bold [&_dt]:text-xs [&_dt]:text-muted">
        <div>
          <dt>實付</dt>
          <dd>
            <FlapAmount value={net} />
          </dd>
        </div>
        {showRewards && (
          <div>
            <dt>省下</dt>
            <dd>
              <FlapAmount value={reward} />
            </dd>
          </div>
        )}
        <div>
          <dt>筆數</dt>
          <dd>
            <FlapAmount value={entries.length} />
          </dd>
        </div>
      </dl>

      <MonthSkyline key={month} dates={dates} days={days} today={today} selected={selected} showRewards={showRewards} onSelect={onSelect} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-11">
        <Panel
          title={formatDay(selected)}
          action={
            <Link to="/record" search={{ date: selected }} className={buttonClass('secondary')}>
              記這天
            </Link>
          }
        >
          {current ? (
            <EntryList
              entries={current.entries}
              action={(entry) =>
                entry.userId === user.id && (
                  <Link
                    to="/record"
                    search={{ id: entry.id }}
                    aria-label={`編輯 ${entry.note || entry.channelName}`}
                    className="press inline-flex size-11 items-center justify-center rounded-lg hover:bg-sunken"
                  >
                    <Pencil size={16} />
                  </Link>
                )
              }
            />
          ) : (
            <p className="py-4 text-muted">這天沒有支出</p>
          )}
        </Panel>

        <Panel
          title="花在哪裡"
          action={
            <Link to="/ledgers/report" className={buttonClass('quiet')}>
              看報表
            </Link>
          }
        >
          {channels.length > 0 ? (
            <ul className="rise divide-y divide-line">
              {channels.map(([name, amount]) => (
                <li key={name} className="py-2">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate">{name}</span>
                    <span className="font-figure text-base font-bold">{formatAmount(amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-line">
                    <div className="grow h-full bg-ink" style={{ width: `${(amount / channels[0][1]) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-muted">這個月還沒有支出</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
