const amount = new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

export const formatAmount = (value: number) => amount.format(value);
export const formatCompact = (value: number) => (value < 10_000 ? amount.format(Math.round(value)) : compact.format(value));
export const formatDay = (date: string) => day.format(new Date(`${date}T00:00:00Z`));
