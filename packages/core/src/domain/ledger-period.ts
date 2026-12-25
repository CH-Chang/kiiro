import { addDays, periodKey, periodRange, type IsoDate } from './calendar.js';
import type { Ledger } from './entities.js';

type Schedule = Pick<Ledger, 'statementDay' | 'closings'>;

export const closingOf = (key: string, { statementDay, closings }: Schedule) =>
  closings.find((date) => periodKey(date, statementDay) === key);

const endOf = (key: string, ledger: Schedule) => closingOf(key, ledger) ?? periodRange(key, ledger.statementDay).to;

export const previousLedgerPeriod = (key: string, { statementDay }: Schedule) =>
  periodKey(addDays(periodRange(key, statementDay).from, -1), statementDay);

export const ledgerPeriodRange = (key: string, ledger: Schedule) => ({
  from: addDays(endOf(previousLedgerPeriod(key, ledger), ledger), 1),
  to: endOf(key, ledger),
});

export function ledgerPeriodOf(date: IsoDate, ledger: Schedule) {
  const key = periodKey(date, ledger.statementDay);
  if (date <= endOf(key, ledger)) return key;
  return periodKey(addDays(periodRange(key, ledger.statementDay).to, 1), ledger.statementDay);
}
