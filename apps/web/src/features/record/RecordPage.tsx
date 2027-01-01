import { addDays, ignoredCardKey, ignoredRuleKey, postingDate, sourcesOf, statementKey, todayInTaipei, type Card, type Channel, type LedgerView, type PaymentTool, type TransactionInput } from '@kiiro/core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { Plus, Trash2 } from '../../shared/ui/icons.js';
import { useId, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { formatAmount, formatDay } from '../../shared/format.js';
import { useAction, useCards, useChannels, useCurrentLedger, useEntries, useLedgers, usePaymentTools } from '../../shared/queries.js';
import { useDebounced } from '../../shared/use-debounced.js';
import { Button } from '../../shared/ui/Button.js';
import { celebrate } from '../../shared/ui/celebrate.js';
import { Choice } from '../../shared/ui/Choice.js';
import { DateInput } from '../../shared/ui/DateInput.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote, Loading, QueryView } from '../../shared/ui/Feedback.js';
import { CheckField } from '../../shared/ui/Field.js';
import { FlapAmount } from '../../shared/ui/FlapAmount.js';
import { Page, Panel } from '../../shared/ui/Page.js';
import { balanceSource, usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { ChannelDialog } from '../channels/ChannelDialog.js';
import { rememberVisit } from '../nearby/remember-visit.js';
import { useNearbyChannels } from '../nearby/use-nearby-channels.js';
import { AmountWheel } from './AmountWheel.js';
import { CardRanking } from './CardRanking.js';
import { ChannelField } from './ChannelField.js';
import { PaymentToolDialog } from './PaymentToolDialog.js';
import { historyDays, rankCards, rankChannels } from './shortlist.js';

const route = getRouteApi('/record');
const trialAmount = 1000;

export function RecordPage() {
  const search = route.useSearch();
  const { id } = search;
  const { gateway } = useSignedIn();
  const cards = useCards();
  const channels = useChannels();
  const tools = usePaymentTools();
  const ledgers = useLedgers();
  const current = useCurrentLedger();
  const existing = useQuery({
    queryKey: ['transaction', id],
    queryFn: () => gateway.transactions.get(id!),
    enabled: Boolean(id),
    staleTime: 0,
    gcTime: 0,
  });
  const remembered = usePreferences();

  const ready = Boolean(cards.data && ledgers.data && channels.data);
  const initial = useMemo((): TransactionInput | undefined => {
    if (id) return existing.data;
    if (!cards.data || !ledgers.data || !channels.data) return undefined;
    const cardId = search.cardId ?? remembered.cardId;
    const owned = cards.data.filter((item) => item.owned);
    const card = cardId === balanceSource ? undefined : (owned.find((item) => item.id === cardId) ?? owned[0]);
    const writable = ledgers.data.filter((ledger) => ledger.role !== 'viewer');
    const ledger = writable.find((item) => item.id === current?.id) ?? writable[0];
    return {
      id: crypto.randomUUID(),
      amount: search.amount ?? 0,
      overseas: channels.data.find((channel) => channel.id === search.channelId)?.region === 'overseas',
      date: search.date ?? todayInTaipei(),
      note: search.note ?? '',
      channelId: search.channelId ?? null,
      cardId: card?.id ?? null,
      paymentToolId: search.paymentToolId ?? (card || cardId === balanceSource ? remembered.paymentToolId : 'cash'),
      ledgerIds: ledger ? [ledger.id] : [],
    };
  }, [search, existing.data, ready]);

  return (
    <Page title={id ? '編輯支出' : '記一筆'}>
      {id && existing.error ? (
        <ErrorNote error={existing.error} />
      ) : (
        <QueryView query={cards}>
          {(cardList) => (
            <QueryView query={channels}>
              {(channelList) => (
                <QueryView query={tools}>
                  {(toolList) => (
                    <QueryView query={ledgers}>
                      {(ledgerList) =>
                        initial ? (
                          <RecordForm
                            key={initial.id}
                            initial={initial}
                            editing={Boolean(id)}
                            cards={cardList.filter((card) => card.owned || card.id === initial.cardId)}
                            channels={channelList}
                            tools={toolList}
                            ledgers={ledgerList}
                          />
                        ) : (
                          <Loading />
                        )
                      }
                    </QueryView>
                  )}
                </QueryView>
              )}
            </QueryView>
          )}
        </QueryView>
      )}
    </Page>
  );
}

const Row = ({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) => (
  <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-3 py-2.5 sm:grid-cols-[4rem_minmax(0,1fr)]">
    {htmlFor ? (
      <label htmlFor={htmlFor} className="flex h-11 items-center text-sm text-muted">
        {label}
      </label>
    ) : (
      <span aria-hidden className="flex h-11 items-center text-sm text-muted">
        {label}
      </span>
    )}
    <div className="min-w-0">{children}</div>
  </div>
);

interface RecordFormProps {
  initial: TransactionInput;
  editing: boolean;
  cards: Card[];
  channels: Channel[];
  tools: PaymentTool[];
  ledgers: LedgerView[];
}

function RecordForm({ initial, editing, cards, channels, tools, ledgers }: RecordFormProps) {
  const { gateway, user } = useSignedIn();
  const navigate = useNavigate();
  const rememberPayment = usePreferences((state) => state.rememberPayment);
  const [form, setForm] = useState(initial);
  const [amount, setAmount] = useState(initial.amount ? String(initial.amount) : '');
  const [deleting, setDeleting] = useState(false);
  const [adding, setAdding] = useState<'channel' | 'tool' | null>(null);
  const amountId = useId();
  const postedId = useId();
  const dateId = useId();
  const noteId = useId();
  const update = (changes: Partial<TransactionInput>) => setForm((value) => ({ ...value, ...changes }));
  const regionOf = (channelId: string | null) => channels.find((channel) => channel.id === channelId)?.region;
  const selectChannel = (channelId: string | null, region = regionOf(channelId)) => {
    const overseas = region ? region === 'overseas' : form.overseas && regionOf(form.channelId) !== 'overseas';
    update({ channelId, overseas });
  };
  const backToCalendar = () => navigate({ to: '/calendar' });

  const tool = tools.find((item) => item.id === form.paymentToolId);
  const sources = sourcesOf(tool ?? { id: form.paymentToolId, needsCard: form.cardId !== null });
  const usesBalance = sources.includes('account');
  const usable = cards.filter((item) => sources.includes(item.kind));
  const chosen = cards.find((item) => item.id === form.cardId);
  const originalTool = tools.find((item) => item.id === initial.paymentToolId);
  const keepsChoice = chosen
    ? usable.includes(chosen)
    : form.cardId && (!originalTool || sourcesOf(originalTool).some((kind) => sources.includes(kind)));
  const cardId = keepsChoice ? form.cardId : usesBalance ? null : (usable[0]?.id ?? null);
  const card = usable.find((item) => item.id === cardId);
  const input = { ...form, amount: Number(amount), cardId };
  const isTrial = !(input.amount > 0);
  const { note: _, ledgerIds: __, cardId: ___, ...purchase } = { ...input, amount: isTrial ? trialAmount : input.amount };
  const settled = useDebounced(JSON.stringify(purchase));
  const quoted: typeof purchase = useMemo(() => JSON.parse(settled), [settled]);
  const comparison = useQuery({
    queryKey: ['comparison', settled],
    queryFn: () => gateway.transactions.compareCards(quoted),
    enabled: usable.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  });
  const quotes = usable.length ? (comparison.data ?? []) : [];
  const isCurrent = quoted.amount === input.amount && !comparison.isPlaceholderData;
  const quote = !isCurrent ? undefined : quotes.find((item) => item.cardId === input.cardId);
  const net = quote?.net ?? input.amount;

  const today = todayInTaipei();
  const ledger = useCurrentLedger();
  const { data: history } = useEntries(ledger?.id, { from: addDays(today, -historyDays), to: today });
  const mine = useMemo(() => (history ?? []).filter((entry) => entry.userId === user.id), [history, user.id]);
  const { nearby, fromGoogle } = useNearbyChannels(channels);
  const rankedChannels = useMemo(() => rankChannels(channels, mine, nearby, cards, today), [channels, mine, nearby, cards, today]);
  const channelName = channels.find((channel) => channel.id === form.channelId)?.name;
  const rankedCards = rankCards(usable, quotes, mine, channelName, today);

  const saving = useAction((api, value: TransactionInput) => api.transactions.save(value), (saved, value) => {
    if (!editing && saved.reward > 0) void celebrate(saved.reward);
    if (!editing && value.channelId && value.date === todayInTaipei()) void rememberVisit(value.channelId);
    rememberPayment(form.paymentToolId, sources.length ? (cardId ?? balanceSource) : null);
  });
  const removing = useAction((api) => api.transactions.delete(form.id));

  const writable = ledgers.filter((ledger) => ledger.role !== 'viewer');
  const selectedLedgers = writable.filter((ledger) => form.ledgerIds.includes(ledger.id));
  const ignoredLedgers = selectedLedgers.filter(
    (ledger) => ledger.ignoreRewards || (cardId !== null && ledger.ignoredRules.includes(ignoredCardKey(cardId))),
  );
  const partialIgnoredLedgers = selectedLedgers.filter(
    (ledger) =>
      cardId !== null &&
      !ledger.ignoreRewards &&
      !ledger.ignoredRules.includes(ignoredCardKey(cardId)) &&
      ledger.ignoredRules.some((key) => key.startsWith(`${cardId}:`)),
  );
  const noticeParts = [
    ignoredLedgers.length
      ? `${ignoredLedgers.map((ledger) => `「${ledger.name}」`).join('、')}已忽略回饋`
      : null,
    partialIgnoredLedgers.length
      ? `${partialIgnoredLedgers.map((ledger) => `「${ledger.name}」`).join('、')}已關閉此卡部分回饋規則`
      : null,
  ].filter(Boolean);
  const rewardNotice = noticeParts.length
    ? `${noticeParts.join('；')},報表不扣除對應回饋,仍會計入卡片額度。`
    : null;
  const isRuleIgnored = (targetCardId: string, ruleId: string) =>
    selectedLedgers.some(
      (ledger) =>
        ledger.ignoreRewards ||
        ledger.ignoredRules.includes(ignoredCardKey(targetCardId)) ||
        ledger.ignoredRules.includes(ignoredRuleKey(targetCardId, ruleId)),
    );
  const locked = editing && initial.ledgerIds.some((ledgerId) => !writable.some((ledger) => ledger.id === ledgerId));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saving.mutate(input, { onSuccess: backToCalendar });
  };

  return (
    <>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-11">
        <div className="min-w-0 divide-y divide-line border-t-2 border-ink">
          <Row label="金額" htmlFor={amountId}>
            <span className="flex items-baseline gap-2 transition-shadow duration-300 focus-within:shadow-[0_3px_0_rgb(var(--marker))]">
              <span className="text-xl text-muted">$</span>
              <input
                id={amountId}
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                autoFocus={!editing}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="w-full min-w-0 bg-transparent font-figure text-4xl font-bold outline-hidden"
              />
            </span>
            <AmountWheel amount={amount} onChange={setAmount} />
          </Row>
          <Row label="日期" htmlFor={dateId}>
            <DateInput id={dateId} value={form.date} onChange={(date) => update({ date, postedOn: form.postedOn && form.postedOn >= date ? form.postedOn : null })} />
          </Row>
          <Row label="備註" htmlFor={noteId}>
            <input
              id={noteId}
              className="control"
              maxLength={200}
              placeholder="可以不填"
              value={form.note}
              onChange={(event) => update({ note: event.target.value })}
            />
          </Row>
          <Row label="通路">
            <ChannelField
              channels={rankedChannels}
              selectedId={form.channelId}
              fromGoogle={fromGoogle}
              onSelect={selectChannel}
              onAdd={() => setAdding('channel')}
            />
          </Row>
          <Row label="付款">
            <Choice
              legend="付款方式"
              hideLegend
              options={tools}
              value={[form.paymentToolId]}
              onChange={([paymentToolId]) => update({ paymentToolId })}
            />
            <Button variant="quiet" className="mt-2" onClick={() => setAdding('tool')}>
              <Plus size={16} aria-hidden />
              新增付款方式
            </Button>
            {cardId && (
              <CheckField label="海外消費" checked={form.overseas} onChange={(event) => update({ overseas: event.target.checked })} />
            )}
          </Row>
          {card?.kind === 'card' && card.postingDays !== undefined && (
            <Row label="入帳日" htmlFor={postedId}>
              <DateInput
                id={postedId}
                clearable
                min={form.date}
                value={form.postedOn ?? ''}
                onChange={(postedOn) => update({ postedOn: postedOn || null })}
              />
              <p className="mt-2 text-xs text-muted">
                {!form.postedOn && `預估 ${formatDay(postingDate(card, form))} 入帳,`}算在 {formatDay(statementKey(postingDate(card, form), card.statementDay))} 結帳的帳單。
              </p>
            </Row>
          )}
          <Row label="帳本">
            <Choice
              legend="記到哪些帳本"
              hideLegend
              multiple
              options={writable}
              value={form.ledgerIds}
              onChange={(ledgerIds) => update({ ledgerIds })}
            />
            {writable.length > 1 && (
              <p className="mt-2 text-xs text-muted">可以選多本。每本都會出現這筆支出,卡片回饋只算一次。</p>
            )}
          </Row>
        </div>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-20">
          {sources.length > 0 && (
            <Panel title={usesBalance ? '用哪個付' : '這筆刷哪張'}>
              {rewardNotice && <p className="mb-2 text-xs text-muted">{rewardNotice}</p>}
              {isTrial && usable.length > 0 && <p className="mb-1 text-xs text-muted">先以 {formatAmount(trialAmount)} 元試算</p>}
              {usable.length || cardId || usesBalance ? (
                <CardRanking cards={rankedCards} quotes={quotes} selectedId={cardId} allowsBalance={usesBalance} isRuleIgnored={isRuleIgnored} onSelect={(cardId) => update({ cardId })} />
              ) : (
                <p className="text-sm">
                  還沒有卡片。
                  <Link to="/cards" className="font-medium underline">
                    先新增一張
                  </Link>
                </p>
              )}
            </Panel>
          )}
          <ErrorNote error={saving.error ?? comparison.error} />
          {locked && <p className="text-sm text-muted">這筆帳記在你沒有編輯權限的共用帳本,無法修改或刪除。</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-3xl font-bold">
              <span className="mr-2 text-sm font-normal text-muted">實付</span>$<FlapAmount value={net} />
            </p>
            <div className="flex gap-2">
              {editing && !locked && (
                <Button variant="danger" onClick={() => setDeleting(true)}>
                  <Trash2 size={16} aria-hidden />
                  刪除
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                busy={saving.isPending}
                disabled={locked || !form.ledgerIds.length || !tool || (sources.length > 0 && !usesBalance && !cardId)}
                className="min-w-28"
              >
                儲存
              </Button>
            </div>
          </div>
        </div>
      </form>
      {adding === 'channel' && (
        <ChannelDialog
          onClose={() => setAdding(null)}
          onSaved={({ id, region }) => {
            selectChannel(id, region);
            setAdding(null);
          }}
        />
      )}
      {adding === 'tool' && (
        <PaymentToolDialog
          onClose={() => setAdding(null)}
          onSaved={({ id }) => {
            update({ paymentToolId: id });
            setAdding(null);
          }}
        />
      )}
      {deleting && (
        <FormDialog
          title="刪除這筆支出"
          submitLabel="刪除"
          danger
          busy={removing.isPending}
          error={removing.error}
          onClose={() => setDeleting(false)}
          onSubmit={() => removing.mutate(undefined, { onSuccess: backToCalendar })}
        >
          <p>會從所有帳本移除,並重新計算之後的卡片回饋。此操作無法復原。</p>
        </FormDialog>
      )}
    </>
  );
}
