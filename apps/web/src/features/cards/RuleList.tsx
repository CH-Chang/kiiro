import { isRequirementMet, todayInTaipei, type Card, type RewardCap, type RewardRule } from '@kiiro/core';
import type { ReactNode } from 'react';
import { useCategories, useChannels, usePaymentTools } from '../../shared/queries.js';
import { describeRule } from './rule-text.js';

interface RuleListProps {
  card: Card;
  rules: RewardRule[];
  renderCap: (cap: RewardCap, rule: RewardRule) => ReactNode;
  renderDetail?: (rule: RewardRule, met: boolean) => ReactNode;
  renderAction?: (rule: RewardRule) => ReactNode;
}

export function RuleList({ card, rules, renderCap, renderDetail, renderAction }: RuleListProps) {
  const { data: channels = [] } = useChannels();
  const { data: categories = [] } = useCategories();
  const { data: tools = [] } = usePaymentTools();
  const today = todayInTaipei();
  return (
    <ul className="divide-y divide-line">
      {rules.map((rule) => {
        const cap = card.caps.find((item) => item.id === rule.capId);
        const ended = Boolean(rule.endDate && rule.endDate < today);
        const met = isRequirementMet(rule, card.statementDay, today);
        return (
          <li key={rule.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-3 md:grid-cols-[4.5rem_minmax(0,1fr)_14rem_auto]">
            <p className={`font-figure text-3xl font-bold ${ended || !met ? 'text-muted' : ''}`}>
              {rule.rate}
              <span className="text-base">%</span>
            </p>
            <div className="min-w-0">
              <p className="font-medium">{rule.name}</p>
              <p className="text-sm text-muted">
                {ended && '已結束 · '}
                {describeRule(rule, { channels, categories, tools })}
              </p>
              {renderDetail?.(rule, met)}
            </div>
            <div className="col-span-2 col-start-2 row-start-2 text-sm md:col-span-1 md:col-start-3 md:row-start-1">
              {cap ? renderCap(cap, rule) : <span className="text-muted">沒有上限</span>}
            </div>
            <div className="col-start-3 row-start-1 md:col-start-4">{renderAction?.(rule)}</div>
          </li>
        );
      })}
    </ul>
  );
}
