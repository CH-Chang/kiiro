import { todayInTaipei, type Card, type CardInput } from '@kiiro/core';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { formatAmount } from '../../shared/format.js';
import { useAction } from '../../shared/queries.js';
import { Button, buttonClass, IconButton } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { EmptyState, ErrorNote } from '../../shared/ui/Feedback.js';
import { CheckField } from '../../shared/ui/Field.js';
import { Pencil, Trash2 } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { useConfirmRequirement } from '../registration/use-confirm-requirement.js';
import { useSignedIn } from '../../stores/session.js';
import { toInput } from './card-input.js';
import type { CardSecrets } from './card-secrets.js';
import { MyCardDialog } from './MyCardDialog.js';
import { kindNames } from './kind-names.js';
import { PlanChoice } from './PlanChoice.js';
import { describeCap, periodNames } from './rule-text.js';
import { RuleList } from './RuleList.js';
import { TargetProgress } from './TargetProgress.js';

export function MyCard({ card, secret }: { card: Card; secret?: CardSecrets }) {
  const navigate = useNavigate();
  const { gateway } = useSignedIn();
  const [dialog, setDialog] = useState<'edit' | 'remove' | null>(null);
  const today = todayInTaipei();
  const { data: usage, error: usageError } = useQuery({
    queryKey: ['cap-usage', card.id, today],
    queryFn: () => gateway.transactions.capUsage(card.id, today),
    enabled: card.caps.length > 0,
  });
  const { data: progress } = useQuery({
    queryKey: ['target-progress', card.id, today],
    queryFn: () => gateway.transactions.targetProgress(card.id, today),
    enabled: card.rules.some((rule) => rule.spendTarget),
  });
  const close = () => setDialog(null);

  const saving = useAction((api, input: CardInput) => api.cards.update(card.id, input));
  const confirming = useConfirmRequirement();

  const rules = card.rules.filter((rule) => !rule.endDate || rule.endDate >= today);

  return (
    <div className="rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{card.name}</h2>
          <p className="text-sm text-muted">
            {[card.bankName, card.kind === 'card' && `每月 ${card.statementDay} 日結帳`, secret?.expiry && `到期 ${secret.expiry}`].filter(Boolean).join(' · ')}
          </p>
          {card.note && <p className="mt-1 wrap-break-word text-sm">{card.note}</p>}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setDialog('edit')}>
            <Pencil size={15} aria-hidden />
            編輯{kindNames[card.kind]}
          </Button>
          <IconButton label="移出我的卡片" onClick={() => setDialog('remove')}>
            <Trash2 size={17} />
          </IconButton>
        </div>
      </header>

      <PlanChoice card={card} />

      <Panel
        title="目前的回饋"
        action={
          <Link to="/cards/rules/$cardId" params={{ cardId: card.id }} className={buttonClass()}>
            設定回饋規則
          </Link>
        }
      >
        <ErrorNote error={confirming.error ?? usageError} />
        {rules.length ? (
          <RuleList
            card={card}
            rules={rules}
            renderDetail={(rule, met) => (
              <>
                {rule.requirement && (
                  <div className="flex flex-wrap items-center gap-x-4">
                    <CheckField
                      label={`${periodNames[rule.requirement.period]}條件已達成`}
                      checked={met}
                      disabled={confirming.isPending}
                      onChange={(event) => confirming.mutate({ card, rule, met: event.target.checked })}
                    />
                    {rule.requirement.url && (
                      <a href={rule.requirement.url} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
                        前往登錄
                      </a>
                    )}
                  </div>
                )}
                {rule.spendTarget && progress?.[rule.id] && <TargetProgress target={rule.spendTarget} progress={progress[rule.id]} />}
              </>
            )}
            renderCap={(cap, rule) => {
              const used = usage?.[cap.id] ?? 0;
              return (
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
              );
            }}
          />
        ) : (
          <EmptyState title="還沒有進行中的回饋。" />
        )}
      </Panel>

      {dialog === 'edit' && <MyCardDialog card={card} onClose={close} onSaved={close} />}
      {dialog === 'remove' && (
        <FormDialog
          title="移出我的卡片"
          submitLabel="移出"
          busy={saving.isPending}
          error={saving.error}
          onClose={close}
          onSubmit={() => saving.mutate({ ...toInput(card), owned: false }, { onSuccess: () => navigate({ to: '/cards' }) })}
        >
          <p>之後記帳不會再出現「{card.name}」。已記錄的支出和回饋規則都會保留。</p>
        </FormDialog>
      )}
    </div>
  );
}
