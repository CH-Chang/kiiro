import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { lazy, Suspense, type CSSProperties } from 'react';
import { Invitations } from '../features/ledgers/Invitations.js';
import { QuickEntry } from '../features/record/QuickEntry.js';
import { SuggestionPrompt } from '../features/suggestions/SuggestionPrompt.js';
import { isNative } from '../platform/native-plugins.js';
import { useCurrentLedger, useLedgers } from '../shared/queries.js';
import { DriftingPaper } from '../shared/ui/DriftingPaper.js';
import { DriveReconnect } from '../shared/ui/DriveReconnect.js';
import { Select } from '../shared/ui/Select.js';
import { usePreferences } from '../stores/preferences.js';

const tabs = [
  { to: '/calendar', label: '日曆' },
  { to: '/cards', label: '卡片' },
  { to: '/ledgers', label: '帳本' },
  { to: '/channels', label: '通路' },
  { to: '/settings', label: '設定' },
] as const;

function LedgerSwitcher() {
  const { data: ledgers = [] } = useLedgers();
  const current = useCurrentLedger();
  const selectLedger = usePreferences((state) => state.selectLedger);
  return (
    <Select
      aria-label="目前帳本"
      options={ledgers.map(({ id, name, shared }) => ({ value: id, label: shared ? `${name}(共用)` : name }))}
      value={current?.id ?? ''}
      onChange={selectLedger}
      placeholder="載入中"
      className="w-auto min-w-0 max-w-56"
    />
  );
}

const RegistrationReminders = lazy(() => import('../features/registration/RegistrationReminders.js'));
const PaymentPrompt = lazy(() => import('../features/payment-notifications/PaymentPrompt.js'));

export function AppShell() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const index = tabs.findIndex(({ to }) => pathname.startsWith(to));
  const recording = pathname.startsWith('/record');
  return (
    <div className={`min-h-dvh ${recording ? '' : 'pb-20 lg:pb-0'}`}>
      <DriftingPaper />
      <header className="topbar sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-10 border-b border-line bg-paper/90 px-4 pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-6 lg:flex-nowrap lg:justify-start lg:px-8 lg:pr-84">
        <Link to="/calendar" className="font-figure text-lg font-bold">
          KIIRO
        </Link>
        <div className="min-w-0 lg:order-last lg:ml-auto">
          <LedgerSwitcher />
        </div>
        <nav aria-label="主要功能" className="relative grid w-full grid-cols-5 lg:w-100">
          <span
            aria-hidden
            className={`nav-indicator absolute -bottom-px left-0 h-1 w-1/5 translate-x-[calc(var(--index)*100%)] bg-marker ${index < 0 ? 'opacity-0' : ''}`}
            style={{ '--index': Math.max(index, 0) } as CSSProperties}
          />
          {tabs.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="grid h-11 place-items-center text-sm text-muted transition-colors hover:text-ink lg:h-14"
              activeProps={{ className: 'font-bold text-ink!' }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <DriveReconnect />
      {!recording && <Invitations />}
      <main>
        <Outlet />
      </main>
      {!recording && <SuggestionPrompt />}
      {!recording && <QuickEntry />}
      {isNative && (
        <Suspense>
          <PaymentPrompt />
          <RegistrationReminders />
        </Suspense>
      )}
    </div>
  );
}
