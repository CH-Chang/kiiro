import { ignoredCardKey, ignoredRuleKey, type Card, type LedgerInput, type LedgerView } from '@kiiro/core';
import { Link } from '@tanstack/react-router';
import { Check, ChevronDown, ChevronRight, Copy, FileText, Pencil, Plus, RefreshCw, Trash2 } from '../../shared/ui/icons.js';
import { useState } from 'react';
import { useAction, useCards, useCurrentLedger, useLedgers } from '../../shared/queries.js';
import { Button, buttonClass, IconButton } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { CheckField, SwitchField, TextField } from '../../shared/ui/Field.js';
import { Page, Panel } from '../../shared/ui/Page.js';
import { usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { MembersPanel } from './MembersPanel.js';

type OpenDialog = 'create' | 'edit' | 'join' | 'delete' | null;

export function LedgersPage() {
  const { source } = useSignedIn();
  const ledgers = useLedgers();
  const current = useCurrentLedger();
  const selectLedger = usePreferences((state) => state.selectLedger);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [code, setCode] = useState('');
  const close = () => setDialog(null);
  const select = (ledger: LedgerView) => {
    selectLedger(ledger.id);
    close();
  };

  const creating = useAction((api, input: LedgerInput) => api.ledgers.create(input), select);
  const updating = useAction((api, input: LedgerInput) => api.ledgers.update(current!.id, input), close);
  const joining = useAction((api) => api.ledgers.join(code), select);
  const removing = useAction((api) => api.ledgers.delete(current!.id), close);

  return (
    <Page
      title="帳本"
      actions={
        <>
          {source === 'server' && <Button onClick={() => setDialog('join')}>輸入邀請碼</Button>}
          <Button variant="primary" onClick={() => setDialog('create')}>
            <Plus size={18} aria-hidden />
            新增帳本
          </Button>
        </>
      }
    >
      <QueryView query={ledgers}>
        {(list) => (
          <div className="grid gap-5 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:items-start">
            <ul className="overflow-hidden rounded-xl border border-line bg-surface">
              {list.map((ledger) => (
                <li key={ledger.id} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    aria-pressed={ledger.id === current?.id}
                    onClick={() => selectLedger(ledger.id)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left hover:bg-sunken aria-pressed:font-bold"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{ledger.name}</span>
                      <span className="text-sm font-normal text-muted">{ledger.shared ? '共用' : '個人'}</span>
                    </span>
                    {ledger.id === current?.id && (
                      <span className="rounded-full bg-ink p-1 text-marker">
                        <Check size={16} aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {current && (
              <div className="min-w-0 space-y-5">
                <Panel title={current.name}>
                  <p className="text-sm text-muted">
                    {current.statementDay ? `每月 ${current.statementDay} 日結算` : '每月月底結算'}
                    {current.ignoreRewards
                      ? ' · 忽略回饋'
                      : current.ignoredRules.length > 0 && ' · 已自訂忽略規則'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to="/ledgers/report" className={buttonClass()}>
                      <FileText size={16} aria-hidden />
                      查看報表
                    </Link>
                    {current.role === 'owner' && (
                      <Button onClick={() => setDialog('edit')}>
                        <Pencil size={16} aria-hidden />
                        編輯
                      </Button>
                    )}
                    {current.role === 'owner' && !current.personal && (
                      <IconButton label="刪除帳本" onClick={() => setDialog('delete')}>
                        <Trash2 size={18} />
                      </IconButton>
                    )}
                  </div>
                </Panel>
                {current.inviteCode && <InvitePanel key={current.id} ledger={current} />}
                {current.shared && <MembersPanel key={`members-${current.id}`} ledger={current} />}
              </div>
            )}
          </div>
        )}
      </QueryView>

      {dialog === 'create' && (
        <LedgerDialog busy={creating.isPending} error={creating.error} onClose={close} onSave={creating.mutate} />
      )}
      {dialog === 'edit' && current && (
        <LedgerDialog ledger={current} busy={updating.isPending} error={updating.error} onClose={close} onSave={updating.mutate} />
      )}
      {dialog === 'join' && (
        <FormDialog
          title="加入共用帳本"
          submitLabel="加入"
          busy={joining.isPending}
          error={joining.error}
          onClose={close}
          onSubmit={() => joining.mutate()}
        >
          <TextField label="邀請碼" required autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} />
        </FormDialog>
      )}
      {dialog === 'delete' && current && (
        <FormDialog
          title={`刪除「${current.name}」`}
          submitLabel="刪除帳本"
          danger
          busy={removing.isPending}
          error={removing.error}
          onClose={close}
          onSubmit={() => removing.mutate()}
        >
          <p>所有成員都會失去這本帳本。只記在這裡的支出,會移到記錄者的個人帳本。</p>
        </FormDialog>
      )}
    </Page>
  );
}

interface LedgerDialogProps {
  ledger?: LedgerView;
  busy: boolean;
  error: Error | null;
  onClose: () => void;
  onSave: (input: LedgerInput) => void;
}

function LedgerDialog({ ledger, busy, error, onClose, onSave }: LedgerDialogProps) {
  const { source } = useSignedIn();
  const { data: cards = [] } = useCards();
  const [name, setName] = useState(ledger?.name ?? '');
  const [shared, setShared] = useState(ledger?.shared ?? false);
  const [statementDay, setStatementDay] = useState(ledger?.statementDay ? String(ledger.statementDay) : '');
  const [ignoreRewards, setIgnoreRewards] = useState(ledger?.ignoreRewards ?? false);
  const [ignoredRules, setIgnoredRules] = useState(ledger?.ignoredRules ?? []);
  const initialIgnored = ledger?.ignoredRules ?? [];
  const shownCards = cards.filter(
    (card) => card.owned || initialIgnored.some((key) => key.startsWith(`${card.id}:`)),
  );
  return (
    <FormDialog
      title={ledger ? '編輯帳本' : '新增帳本'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={() =>
        onSave({ name, shared, statementDay: statementDay ? Number(statementDay) : null, ignoreRewards, ignoredRules })
      }
    >
      <TextField label="帳本名稱" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
      <TextField
        label="每月結算日"
        hint="留空則以月底結算"
        type="number"
        min={1}
        max={31}
        value={statementDay}
        onChange={(event) => setStatementDay(event.target.value)}
      />
      <SwitchField
        label="忽略回饋"
        hint="月曆與報表不扣除回饋,卡片額度照算"
        checked={ignoreRewards}
        onChange={(event) => setIgnoreRewards(event.target.checked)}
      />
      {!ignoreRewards && shownCards.length > 0 && (
        <IgnoredRulesField cards={shownCards} value={ignoredRules} onChange={setIgnoredRules} />
      )}
      {source === 'server' && !ledger?.personal && (
        <CheckField label="和其他人共用" checked={shared} onChange={(event) => setShared(event.target.checked)} />
      )}
    </FormDialog>
  );
}

function IgnoredRulesField({
  cards,
  value,
  onChange,
}: {
  cards: Card[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = new Set(value);
  const toggleCard = (cardId: string) => {
    const wholeKey = ignoredCardKey(cardId);
    const others = value.filter((key) => !key.startsWith(`${cardId}:`));
    onChange(selected.has(wholeKey) ? others : [...others, wholeKey]);
  };
  const toggleRule = (cardId: string, ruleId: string) => {
    const ruleKey = ignoredRuleKey(cardId, ruleId);
    onChange(selected.has(ruleKey) ? value.filter((key) => key !== ruleKey) : [...value, ruleKey]);
  };

  return (
    <fieldset className="min-w-0 space-y-1.5">
      <legend className="text-sm font-medium">指定忽略的卡片與規則</legend>
      <ul className="divide-y divide-line rounded-lg border border-line">
        {cards.map((card) => {
          const wholeKey = ignoredCardKey(card.id);
          const wholeIgnored = selected.has(wholeKey);
          const ruleCount = card.rules.filter((rule) => selected.has(ignoredRuleKey(card.id, rule.id))).length;
          const expanded = openId === card.id;
          return (
            <li key={card.id} className="px-3">
              <div className="flex items-center justify-between gap-2">
                <CheckField
                  label={`${card.bankName} ${card.name}`}
                  checked={wholeIgnored}
                  onChange={() => toggleCard(card.id)}
                />
                {card.rules.length > 0 && (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? null : card.id)}
                    className="flex min-h-11 shrink-0 items-center gap-1 text-xs text-muted hover:text-ink"
                  >
                    {wholeIgnored ? '整張卡' : ruleCount > 0 ? `${ruleCount}/${card.rules.length} 條` : '選擇規則'}
                    {expanded ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
                  </button>
                )}
              </div>
              {expanded && (
                <div className="border-t border-line pb-2 pl-6 pt-1">
                  {card.rules.map((rule) => (
                    <CheckField
                      key={rule.id}
                      label={`${rule.name} (${rule.rate}%)`}
                      disabled={wholeIgnored}
                      checked={wholeIgnored || selected.has(ignoredRuleKey(card.id, rule.id))}
                      onChange={() => toggleRule(card.id, rule.id)}
                    />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function InvitePanel({ ledger }: { ledger: LedgerView }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<Error | null>(null);
  const rotating = useAction((api) => api.ledgers.rotateInvite(ledger.id), () => setCopied(false));
  const copy = () =>
    navigator.clipboard.writeText(ledger.inviteCode!).then(
      () => setCopied(true),
      () => setCopyError(new Error('無法複製,請手動選取邀請碼')),
    );
  return (
    <Panel title="邀請碼">
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-lg bg-sunken px-3 py-2.5 font-sans font-bold tracking-wider">
          {ledger.inviteCode}
        </code>
        <Button onClick={copy}>
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copied ? '已複製' : '複製'}
        </Button>
        <Button onClick={() => rotating.mutate()} busy={rotating.isPending}>
          <RefreshCw size={16} aria-hidden />
          更換
        </Button>
      </div>
      <p className="my-3 text-sm text-muted">知道邀請碼的人可以加入並記帳。更換後,舊的邀請碼會立即失效。</p>
      <ErrorNote error={rotating.error ?? copyError} />
    </Panel>
  );
}
