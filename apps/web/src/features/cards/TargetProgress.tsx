import type { SpendTarget, TargetProgress as Progress } from '@kiiro/core';
import { formatAmount } from '../../shared/format.js';
import { periodNames } from './rule-text.js';

export function TargetProgress({ target, progress }: { target: SpendTarget; progress: Progress }) {
  const goals = [
    { unit: '元', goal: target.amount, done: progress.amount },
    { unit: '筆', goal: target.count ?? 0, done: progress.count },
  ].filter(({ goal }) => goal > 0);
  const left = goals.filter(({ goal, done }) => done < goal).map(({ unit, goal, done }) => `${formatAmount(goal - done)} ${unit}`);
  return (
    <div className="mt-2 max-w-sm space-y-1.5 text-sm">
      <p>
        <span className="text-muted">{periodNames[target.period]}累積</span> {left.length ? `還差 ${left.join('、')}` : '已達標'}
      </p>
      {goals.map(({ unit, goal, done }) => (
        <div key={unit} className="flex items-center gap-3">
          <progress aria-label={`累積${unit === '元' ? '金額' : '筆數'}`} max={goal} value={Math.min(done, goal)} className="meter grow h-3 flex-1" />
          <span className="shrink-0 font-figure font-bold">
            {formatAmount(done)} / {formatAmount(goal)} {unit}
          </span>
        </div>
      ))}
    </div>
  );
}
