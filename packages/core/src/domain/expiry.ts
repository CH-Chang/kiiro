import { daysBetween, lastDayOfMonth, type IsoDate } from './calendar.js';

export type ExpiryLevel = 'valid' | 'notice' | 'warning' | 'urgent' | 'expired';

export interface ExpiryStatus {
  validThrough: IsoDate;
  daysLeft: number;
  level: ExpiryLevel;
}

const levelFor = (daysLeft: number): ExpiryLevel => {
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 7) return 'urgent';
  if (daysLeft <= 30) return 'warning';
  if (daysLeft <= 60) return 'notice';
  return 'valid';
};

export function expiryStatus(expiry: string, today: IsoDate): ExpiryStatus {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) throw new RangeError('Expiry must be MM/YY');
  const validThrough = lastDayOfMonth(2000 + Number(match[2]), Number(match[1]));
  const daysLeft = daysBetween(today, validThrough);
  return { validThrough, daysLeft, level: levelFor(daysLeft) };
}
