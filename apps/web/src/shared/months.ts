import { lastDayOfMonth, parseIsoDate } from '@kiiro/core';

export const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

export const shiftMonth = (month: string, offset: number) => {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
};

export const monthRange = (month: string) => {
  const { year, month: number } = parseIsoDate(`${month}-01`);
  return { from: `${month}-01`, to: lastDayOfMonth(year, number) };
};

export const monthTitle = (month: string) => `${Number(month.slice(0, 4))} 年 ${Number(month.slice(5))} 月`;

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
