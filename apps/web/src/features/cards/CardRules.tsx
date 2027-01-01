import { isRuleActive, todayInTaipei, type Card, type CardInput, type IsoDate, type RewardRule } from '@kiiro/core';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useAction, useCategories, useChannels, usePaymentTools } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { EmptyState } from '../../shared/ui/Feedback.js';
import { SwitchField } from '../../shared/ui/Field.js';
import { Pencil, Plus, Trash2 } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { usePreferences } from '../../stores/preferences.js';
import { keepsConditions, toInput } from './card-input.js';
import { CardFormDialog } from './CardFormDialog.js';
import { kindNames } from './kind-names.js';
import { MyCardDialog } from './MyCardDialog.js';
import { PlanChoice } from './PlanChoice.js';
import { RecalculateDialog } from './RecalculateDialog.js';
import { describeCap } from './rule-text.js';
import { RuleDialog } from './RuleDialog.js';
import { RuleList } from './RuleList.js';

type OpenDialog =
  | { type: 'edit' | 'join' | 'delete' }
  | { type: 'recalculate'; defaultFrom?: IsoDate; message?: string }
  | { type: 'rule'; rule?: RewardRule }
  | null;

const earliestChangedStart = (before: Card, after: Card): IsoDate | undefined => {
  const previous = new Map(before.rules.map((rule) => [rule.id, JSON.stringify(rule)]));
  const next = new Map(after.rules.map((rule) => [rule.id, JSON.stringify(rule)]));
  const changed = [
    ...after.rules.filter((rule) => previous.get(rule.id) !== next.get(rule.id)),
    ...before.rules.filter((rule) => next.get(rule.id) !== previous.get(rule.id)),
  ];
  const dates = changed.flatMap((rule) => rule.startDate ?? []).sort();
  return dates[0];
};

export function CardRules({ card }: { card: Card }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [recalcPrompt, setRecalcPrompt] = useState<{ defaultFrom?: IsoDate } | null>(null);
  const { data: channels = [] } = useChannels();
  const { data: categories = [] } = useCategories();
  const { data: tools = [] } = usePaymentTools();
  const { activeRulesOnly, setActiveRulesOnly } = usePreferences();
  const today = todayInTaipei();
  const activeRules = card.rules.filter((rule) => isRuleActive(rule, card, today));
  const hidden = card.rules.length - activeRules.length;
  const close = () => setDialog(null);
  const saving = useAction(
    async (api, input: CardInput) => {
      const saved = await api.cards.update(card.id, input);
      if (!keepsConditions(input.rules, saved.rules)) throw new Error('伺服器版本過舊,部分條件沒有儲存。請更新伺服器。');
      return saved;
    },
    (saved) => {
      close();
      const affected =
        saved.owned &&
        (JSON.stringify(card.rules) !== JSON.stringify(saved.rules) ||
          JSON.stringify(card.caps) !== JSON.stringify(saved.caps) ||
          card.planPolicy !== saved.planPolicy);
      if (affected) {
        const next = earliestChangedStart(card, saved);
        setRecalcPrompt((current) => {
          const prev = current?.defaultFrom;
          return { defaultFrom: prev && next ? (prev < next ? prev : next) : (next ?? prev) };
        });
      }
    },
  );
  const removing = useAction((api) => api.cards.delete(card.id));

  return (
    <div className="rise min-w-0 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{card.name}</h2>
          <p className="text-sm text-muted">
            {card.bankName} · {card.owned ? '已加入我的卡片' : '還沒加入我的卡片'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!card.owned && card.rules.length > 0 && (
            <Button variant="primary" onClick={() => setDialog({ type: 'join' })}>
              加入我的卡片
            </Button>
          )}
          <Button onClick={() => setDialog({ type: 'edit' })}>
            <Pencil size={15} aria-hidden />
            編輯{kindNames[card.kind]}
          </Button>
          <IconButton label={`刪除${kindNames[card.kind]}與規則`} onClick={() => setDialog({ type: 'delete' })}>
            <Trash2 size={17} />
          </IconButton>
        </div>
      </header>

      <PlanChoice card={card} />

      {recalcPrompt && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-marker bg-sunken px-4 py-3 text-sm"
        >
          <span>規則已更新,要重新計算已記錄的支出嗎?</span>
          <div className="flex gap-2">
            <Button variant="quiet" onClick={() => setRecalcPrompt(null)}>
              略過
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setDialog({
                  type: 'recalculate',
                  defaultFrom: recalcPrompt.defaultFrom,
                  message: '規則已更新,是否立即重算這張卡從這天起已記錄的支出?',
                });
                setRecalcPrompt(null);
              }}
            >
              重新計算
            </Button>
          </div>
        </div>
      )}

      <Panel
        title={card.rules.length ? `${card.rules.length} 條回饋規則` : '回饋規則'}
        action={
          <div className="flex gap-1">
            {card.owned && (
              <Button variant="quiet" onClick={() => setDialog({ type: 'recalculate' })}>
                重新計算
              </Button>
            )}
            <Button onClick={() => setDialog({ type: 'rule' })}>
              <Plus size={16} aria-hidden />
              新增規則
            </Button>
          </div>
        }
      >
        {card.rules.length ? (
          <>
            {hidden > 0 && (
              <SwitchField
                label="只看目前生效"
                hint={`${activeRulesOnly ? '已隱藏' : '有'} ${hidden} 條未生效:不在活動期間、條件未達成或屬於其他方案`}
                checked={activeRulesOnly}
                onChange={(event) => setActiveRulesOnly(event.target.checked)}
              />
            )}
            <RuleList
              card={card}
              rules={activeRulesOnly ? activeRules : card.rules}
              renderCap={(cap, rule) => <span className="text-muted">{describeCap(cap, rule.unit)}</span>}
              renderAction={(rule) => (
                <IconButton label={`編輯 ${rule.name}`} onClick={() => setDialog({ type: 'rule', rule })}>
                  <Pencil size={15} />
                </IconButton>
              )}
            />
          </>
        ) : (
          <EmptyState title={`依官方公告設定回饋,例如「${card.kind === 'account' ? 'iPASS MONEY 2%' : 'LINE Pay 3%'},每月上限 200 元」。`} />
        )}
      </Panel>

      {dialog?.type === 'edit' && (
        <CardFormDialog initial={toInput(card)} card={card} onClose={close} onSaved={close} />
      )}
      {dialog?.type === 'join' && <MyCardDialog card={card} onClose={close} onSaved={close} />}
      {dialog?.type === 'rule' && (
        <RuleDialog
          card={toInput(card)}
          rule={dialog.rule}
          names={{ channels, categories, tools }}
          busy={saving.isPending}
          error={saving.error}
          onClose={close}
          onSave={saving.mutate}
        />
      )}
      {dialog?.type === 'recalculate' && (
        <RecalculateDialog
          card={card}
          defaultFrom={dialog.defaultFrom}
          message={dialog.message}
          onClose={close}
        />
      )}
      {dialog?.type === 'delete' && (
        <FormDialog
          title={`刪除${kindNames[card.kind]}與規則`}
          submitLabel="刪除"
          danger
          busy={removing.isPending}
          error={removing.error}
          onClose={close}
          onSubmit={() => removing.mutate(undefined, { onSuccess: () => navigate({ to: '/cards/rules' }) })}
        >
          <p>{card.owned && '也會從我的卡片移除。'}已記錄的支出與回饋會保留。</p>
        </FormDialog>
      )}
    </div>
  );
}
