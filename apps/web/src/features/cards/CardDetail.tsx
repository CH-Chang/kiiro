import { isRequirementMet, periodKey, periodRange, todayInTaipei, type Card, type CardInput, type RewardRule } from '@kiiro/core';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Pencil, Plus, Trash2 } from '../../shared/ui/icons.js';
import { useState } from 'react';
import { formatAmount } from '../../shared/format.js';
import { useAction, useCategories, usePaymentTools, useChannels } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { EmptyState, ErrorNote } from '../../shared/ui/Feedback.js';
import { CheckField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { CardFormDialog } from './CardFormDialog.js';
import { applyRule } from './apply-rule.js';
import { RecalculateDialog } from './RecalculateDialog.js';
import { setRequirementMet } from './requirement.js';
import { describeCap, describeRule, periodNames } from './rule-text.js';
import { RuleDialog } from './RuleDialog.js';
import type { CardSecrets } from './card-secrets.js';

const toInput = ({ id: _, userId: __, archived: ___, ...input }: Card): CardInput => input;

type OpenDialog = { type: 'edit' | 'delete' | 'recalculate' } | { type: 'rule'; rule?: RewardRule } | null;

export function CardDetail({ card, secret }: { card: Card; secret?: CardSecrets }) {
  const navigate = useNavigate();
  const { gateway } = useSignedIn();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { data: channels = [] } = useChannels();
  const { data: categories = [] } = useCategories();
  const { data: tools = [] } = usePaymentTools();
  const names = { channels, categories, tools };
  const today = todayInTaipei();
  const { data: usage, error: usageError } = useQuery({
    queryKey: ['cap-usage', card.id, today],
    queryFn: () => gateway.transactions.capUsage(card.id, today),
    enabled: card.caps.length > 0,
  });
  const close = () => setDialog(null);

  const saving = useAction((api, input: CardInput) => api.cards.update(card.id, input), close);
  const confirming = useAction(async (api, { rule, met }: { rule: RewardRule; met: boolean }) => {
    const { period } = rule.requirement!;
    const statementDay = period === 'month' ? null : card.statementDay;
    const from = period === 'campaign' ? (rule.startDate ?? '2000-01-01') : periodRange(periodKey(today, statementDay), statementDay).from;
    const updated = setRequirementMet(rule, card.statementDay, today, met);
    await api.cards.update(card.id, applyRule(toInput(card), updated, rule.id, card.caps.find((cap) => cap.id === rule.capId)));
    await api.transactions.recalculate(card.id, from);
  });
  const removing = useAction((api) => api.cards.delete(card.id));

  const plans = [...new Set(card.rules.flatMap((rule) => rule.planId ?? []))];
  const activePlan = card.planSwitches
    .filter((change) => change.from <= today)
    .reduce<string | undefined>((_, change) => change.planId, undefined);
  const switchPlan = (planId: string) =>
    saving.mutate({
      ...toInput(card),
      planSwitches: [...card.planSwitches.filter((change) => change.from !== today), { planId, from: today }].sort((a, b) =>
        a.from.localeCompare(b.from),
      ),
    });

  return (
    <div className="rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{card.name}</h2>
          <p className="text-sm text-muted">
            {[card.bankName, `每月 ${card.statementDay} 日結帳`, secret?.expiry && `到期 ${secret.expiry}`].filter(Boolean).join(' · ')}
          </p>
          {card.note && <p className="mt-1 wrap-break-word text-sm">{card.note}</p>}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setDialog({ type: 'edit' })}>
            <Pencil size={15} aria-hidden />
            編輯卡片
          </Button>
          <IconButton label="移除卡片" onClick={() => setDialog({ type: 'delete' })}>
            <Trash2 size={17} />
          </IconButton>
        </div>
      </header>

      {plans.length > 0 && (
        <Panel>
          <Choice
            legend={card.planPolicy === 'daily' ? '今天使用的方案' : '本月使用的方案'}
            options={plans.map((plan) => ({ id: plan, name: plan }))}
            value={activePlan ? [activePlan] : []}
            onChange={([plan]) => switchPlan(plan)}
          />
          <div className="mt-3">
            <ErrorNote error={saving.error} />
          </div>
        </Panel>
      )}

      <Panel
        title={card.rules.length ? `${card.rules.length} 條回饋規則` : '回饋規則'}
        action={
          <div className="flex gap-1">
            <Button variant="quiet" onClick={() => setDialog({ type: 'recalculate' })}>
              重新計算
            </Button>
            <Button onClick={() => setDialog({ type: 'rule' })}>
              <Plus size={16} aria-hidden />
              新增規則
            </Button>
          </div>
        }
      >
        <ErrorNote error={confirming.error ?? usageError} />
        {card.rules.length ? (
          <ul className="divide-y divide-line">
            {card.rules.map((rule) => {
              const cap = card.caps.find((item) => item.id === rule.capId);
              const used = (cap && usage?.[cap.id]) ?? 0;
              const ended = Boolean(rule.endDate && rule.endDate < today);
              const met = isRequirementMet(rule, card.statementDay, today);
              const inactive = ended || !met;
              return (
                <li key={rule.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-3 md:grid-cols-[4.5rem_minmax(0,1fr)_14rem_auto]">
                  <p className={`font-figure text-3xl font-bold ${inactive ? 'text-muted' : ''}`}>
                    {rule.rate}
                    <span className="text-base">%</span>
                  </p>
                  <div className="min-w-0">
                    <p className="font-medium">
                      {rule.name}
                      {ended && ' (已結束)'}
                    </p>
                    <p className="text-sm text-muted">{describeRule(rule, names)}</p>
                    {rule.requirement && !ended && (
                      <CheckField
                        label={`${periodNames[rule.requirement.period]}條件已達成`}
                        checked={met}
                        disabled={confirming.isPending}
                        onChange={(event) => confirming.mutate({ rule, met: event.target.checked })}
                      />
                    )}
                  </div>
                  <div className="col-span-2 col-start-2 row-start-2 text-sm md:col-span-1 md:col-start-3 md:row-start-1">
                    {cap ? (
                      <>
                        <div className="flex justify-between gap-3">
                          <span className="text-muted">{describeCap(cap, rule.unit)}</span>
                          <span className="shrink-0 font-figure font-bold">
                            {usage ? formatAmount(used) : '–'} / {formatAmount(cap.limit)}
                          </span>
                        </div>
                        <progress
                          aria-label={`${rule.name} 已用額度`}
                          data-full={used >= cap.limit || undefined}
                          max={cap.limit}
                          value={used}
                          className="meter grow mt-1.5 h-3 w-full"
                        />
                      </>
                    ) : (
                      <span className="text-muted">沒有上限</span>
                    )}
                  </div>
                  <IconButton
                    label={`編輯 ${rule.name}`}
                    onClick={() => setDialog({ type: 'rule', rule })}
                    className="col-start-3 row-start-1 md:col-start-4"
                  >
                    <Pencil size={15} />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="依銀行官網設定回饋,例如「LINE Pay 3%,每月上限 200 元」。" />
        )}
      </Panel>

      {dialog?.type === 'edit' && (
        <CardFormDialog initial={toInput(card)} card={card} secrets={secret} onClose={close} onSaved={close} />
      )}
      {dialog?.type === 'rule' && (
        <RuleDialog
          card={toInput(card)}
          rule={dialog.rule}
          names={names}
          busy={saving.isPending}
          error={saving.error}
          onClose={close}
          onSave={saving.mutate}
        />
      )}
      {dialog?.type === 'recalculate' && <RecalculateDialog card={card} onClose={close} />}
      {dialog?.type === 'delete' && (
        <FormDialog
          title="移除卡片"
          submitLabel="移除"
          danger
          busy={removing.isPending}
          error={removing.error}
          onClose={close}
          onSubmit={() => removing.mutate(undefined, { onSuccess: () => navigate({ to: '/cards' }) })}
        >
          <p>之後記帳不會再出現這張卡。已記錄的支出與回饋會保留。</p>
        </FormDialog>
      )}
    </div>
  );
}
