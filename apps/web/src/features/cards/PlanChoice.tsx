import { todayInTaipei, type Card } from '@kiiro/core';
import { useAction } from '../../shared/queries.js';
import { Choice } from '../../shared/ui/Choice.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { Panel } from '../../shared/ui/Page.js';
import { toInput } from './card-input.js';

export function PlanChoice({ card }: { card: Card }) {
  const today = todayInTaipei();
  const plans = [...new Set(card.rules.flatMap((rule) => rule.planId ?? []))];
  const active = card.planSwitches.findLast((change) => change.from <= today)?.planId;
  const switching = useAction((api, planId: string) => {
    const others = card.planSwitches.filter((change) => change.from !== today);
    const planSwitches = [...others, { planId, from: today }].sort((a, b) => a.from.localeCompare(b.from));
    return api.cards.update(card.id, { ...toInput(card), planSwitches });
  });
  if (!plans.length) return null;
  return (
    <Panel>
      <Choice
        legend={card.planPolicy === 'daily' ? '今天使用的方案' : '本月使用的方案'}
        options={plans.map((plan) => ({ id: plan, name: plan }))}
        value={active ? [active] : []}
        onChange={([plan]) => switching.mutate(plan)}
      />
      <ErrorNote error={switching.error} />
    </Panel>
  );
}
