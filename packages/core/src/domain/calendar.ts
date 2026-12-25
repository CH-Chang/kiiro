export type IsoDate = string;

const pad = (value: number) => String(value).padStart(2, '0');

const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function parseIsoDate(date: IsoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError(`Invalid date: ${date}`);
  const [year, month, day] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`Invalid date: ${date}`);
  }
  return { year, month, day };
}

export const monthKey = (date: IsoDate) => {
  const { year, month } = parseIsoDate(date);
  return `${year}-${pad(month)}`;
};

export function statementKey(date: IsoDate, statementDay: number): IsoDate {
  let { year, month, day } = parseIsoDate(date);
  if (day > Math.min(statementDay, daysInMonth(year, month))) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return `${year}-${pad(month)}-${pad(Math.min(statementDay, daysInMonth(year, month)))}`;
}

export const weekdayOf = (date: IsoDate) => new Date(`${date}T00:00:00Z`).getUTCDay();

export const addDays = (date: IsoDate, days: number): IsoDate =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function periodRange(key: string, statementDay: number | null) {
  const [year, month] = key.split('-').map(Number);
  if (statementDay === null) return { from: `${key}-01`, to: lastDayOfMonth(year, month) };
  const previous = month === 1 ? [year - 1, 12] : [year, month - 1];
  const previousEnd = statementKey(`${previous[0]}-${pad(previous[1])}-01`, statementDay);
  return { from: addDays(previousEnd, 1), to: statementKey(`${year}-${pad(month)}-01`, statementDay) };
}

export const periodKey = (date: IsoDate, statementDay: number | null) =>
  statementDay === null ? monthKey(date) : statementKey(date, statementDay);

const taipeiDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' });

export const todayInTaipei = (now = new Date()): IsoDate => taipeiDate.format(now);

export const daysBetween = (from: IsoDate, to: IsoDate) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const lastDayOfMonth = (year: number, month: number): IsoDate =>
  `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`;
