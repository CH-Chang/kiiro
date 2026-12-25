import { addDays, monthKey, type IsoDate, type PlanSwitch } from '@kiiro/core';

export const planOn = (switches: PlanSwitch[], date: IsoDate) => switches.findLast((change) => change.from <= date)?.planId;

const tidy = (switches: PlanSwitch[]) =>
  switches
    .toSorted((a, b) => a.from.localeCompare(b.from))
    .filter((change, index, sorted) => change.planId !== sorted[index - 1]?.planId);

export const startPlan = (switches: PlanSwitch[], planId: string, from: IsoDate) =>
  tidy([...switches.filter((change) => change.from !== from), { planId, from }]);

export function paintPlan(switches: PlanSwitch[], planId: string, from: IsoDate, to: IsoDate) {
  const next = addDays(to, 1);
  const resumed = planOn(switches, next);
  return tidy([
    ...switches.filter((change) => change.from < from || change.from > next),
    { planId, from },
    ...(resumed ? [{ planId: resumed, from: next }] : []),
  ]);
}

export const setMonthPlan = (switches: PlanSwitch[], planId: string, month: string) =>
  tidy([...switches.filter((change) => monthKey(change.from) !== month), { planId, from: `${month}-01` }]);
