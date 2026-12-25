import {
  addDays,
  isRequirementMet,
  periodKey,
  periodRange,
  type Card,
  type IsoDate,
  type RewardRule,
} from '@kiiro/core';

export interface Registration {
  card: Card;
  rule: RewardRule;
  until?: IsoDate;
}

export interface Reminder {
  id: number;
  date: IsoDate;
  title: string;
  body: string;
}

const upcomingPeriods = 3;
const warningDays = 3;

function windowOn(rule: RewardRule, card: Card, date: IsoDate): { from: IsoDate; to?: IsoDate } {
  const { startDate, endDate } = rule;
  const { period } = rule.requirement!;
  if (period === 'campaign') return { from: startDate ?? date, to: endDate };
  const statementDay = period === 'month' ? null : card.statementDay;
  const { from, to } = periodRange(periodKey(date, statementDay), statementDay);
  return { from: startDate && startDate > from ? startDate : from, to: endDate && endDate < to ? endDate : to };
}

const registrable = (cards: Card[], today: IsoDate) =>
  cards.flatMap((card) =>
    card.rules.filter((rule) => rule.requirement && (!rule.endDate || rule.endDate >= today)).map((rule) => ({ card, rule })),
  );

export const pendingRegistrations = (cards: Card[], today: IsoDate): Registration[] =>
  registrable(cards, today)
    .filter(({ card, rule }) => (!rule.startDate || rule.startDate <= today) && !isRequirementMet(rule, card.statementDay, today))
    .map(({ card, rule }) => ({ card, rule, until: windowOn(rule, card, today).to }))
    .sort((a, b) => (a.until ?? '9999').localeCompare(b.until ?? '9999'));

export function upcomingReminders(cards: Card[], today: IsoDate): Reminder[] {
  const groups = new Map<number, { date: IsoDate; ending: boolean; names: string[] }>();
  const remind = (date: IsoDate, ending: boolean, name: string) => {
    if (date < today) return;
    const id = Number(date.replaceAll('-', '')) * 10 + Number(ending);
    const group = groups.get(id);
    if (group) group.names.push(name);
    else groups.set(id, { date, ending, names: [name] });
  };
  for (const { card, rule } of registrable(cards, today)) {
    const name = `${card.name} ${rule.name}`;
    let date: IsoDate | undefined = rule.startDate && rule.startDate > today ? rule.startDate : today;
    for (let index = 0; index < upcomingPeriods && date && (!rule.endDate || date <= rule.endDate); index += 1) {
      const { from, to }: { from: IsoDate; to?: IsoDate } = windowOn(rule, card, date);
      if (!isRequirementMet(rule, card.statementDay, date)) {
        remind(from, false, name);
        if (to && addDays(to, -warningDays) > from) remind(addDays(to, -warningDays), true, name);
      }
      date = to && rule.requirement!.period !== 'campaign' ? addDays(to, 1) : undefined;
    }
  }
  return [...groups]
    .map(([id, { date, ending, names }]) => ({
      id,
      date,
      title: ending ? `${names.length} 個活動快截止,還沒登錄` : `${names.length} 個活動可以登錄了`,
      body: names.join('、'),
    }))
    .sort((a, b) => a.id - b.id);
}
