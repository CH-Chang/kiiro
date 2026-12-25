import { activePlan, monthKey, todayInTaipei, type Card, type IsoDate, type PlanSwitch } from '@kiiro/core';
import { useState } from 'react';
import { monthTitle, shiftMonth } from '../../shared/months.js';
import { useAction } from '../../shared/queries.js';
import { IconButton } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { ChevronLeft, ChevronRight } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { toInput } from './card-input.js';
import { setMonthPlan } from './plan-switches.js';
import { PlanCalendar } from './PlanCalendar.js';

export function PlanChoice({ card }: { card: Card }) {
  const today = todayInTaipei();
  const [month, setMonth] = useState(monthKey(today));
  const plans = [...new Set(card.rules.flatMap((rule) => rule.planId ?? []))];
  const changing = useAction(async (api, { planSwitches, from }: { planSwitches: PlanSwitch[]; from: IsoDate }) => {
    await api.cards.update(card.id, { ...toInput(card), planSwitches });
    await api.transactions.recalculate(card.id, from);
  });
  const change = (planSwitches: PlanSwitch[], from: IsoDate) => changing.mutate({ planSwitches, from });
  const switches = changing.isPending ? changing.variables.planSwitches : card.planSwitches;
  if (!plans.length) return null;
  return (
    <Panel
      title="切換方案"
      action={
        <div className="flex items-center">
          <IconButton label="上個月的方案" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft size={18} />
          </IconButton>
          <span aria-live="polite" className="text-sm font-medium">
            {monthTitle(month)}
          </span>
          <IconButton label="下個月的方案" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight size={18} />
          </IconButton>
        </div>
      }
    >
      <fieldset disabled={changing.isPending} aria-busy={changing.isPending} className="space-y-3">
        {!switches.length && <p className="border-l-4 border-marker pl-3 text-sm">選擇方案後,才會計算方案的回饋。</p>}
        {card.planPolicy === 'daily' ? (
          <PlanCalendar plans={plans} switches={switches} month={month} today={today} onChange={change} />
        ) : (
          <Choice
            legend="這個月使用的方案"
            options={plans.map((plan) => ({ id: plan, name: plan }))}
            value={[activePlan({ ...card, planSwitches: switches }, `${month}-01`) ?? '']}
            onChange={([planId]) => planId && change(setMonthPlan(card.planSwitches, planId, month), `${month}-01`)}
          />
        )}
        <ErrorNote error={changing.error} />
      </fieldset>
    </Panel>
  );
}
