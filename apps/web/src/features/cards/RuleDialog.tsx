import {
  calculateRewards,
  isRequirementMet,
  sourcesOf,
  todayInTaipei,
  type CardInput,
  type RewardCap,
  type RewardMatcher,
  type RewardPeriod,
  type RewardRule,
  type RewardUnit,
  type SpendTarget,
} from '@kiiro/core';
import { useState, type ReactNode } from 'react';
import { formatAmount } from '../../shared/format.js';
import { weekdays } from '../../shared/months.js';
import { Button } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { CheckField, DateField, SelectField, TextField } from '../../shared/ui/Field.js';
import { Plus } from '../../shared/ui/icons.js';
import { categoryOptions } from '../channels/category-options.js';
import { ChannelsField } from '../channels/ChannelPicker.js';
import { applyRule } from './apply-rule.js';
import { setRequirementMet } from './requirement.js';
import { describeCap, describeParts, periodNames, unitNames, type RuleNames } from './rule-text.js';

interface RuleDialogProps {
  card: CardInput;
  rule?: RewardRule;
  names: RuleNames;
  busy: boolean;
  error: Error | null;
  onClose: () => void;
  onSave: (card: CardInput) => void;
}

const sampleAmounts = [300, 1000, 3000, 10000];
const sampleRule: RewardRule = { id: 'sample', name: '', rate: 0, unit: 'cash', unitValue: 1, stackGroup: 'sample', match: {} };
const defaultUnitValues: Record<RewardUnit, number> = { cash: 1, point: 1, mile: 0.4 };
const unitLabels: Record<RewardUnit, string> = { cash: '現金', point: '點數', mile: '哩程' };
const units = (Object.keys(unitLabels) as RewardUnit[]).map((value) => ({ value, label: unitLabels[value] }));
const allPeriods = (Object.keys(periodNames) as RewardPeriod[]).map((value) => ({ value, label: periodNames[value] }));
const currentPeriodNames: Record<RewardPeriod, string> = { month: '本月', statement: '本期帳單', campaign: '這次活動' };

const createRule = (): RewardRule => ({
  id: crypto.randomUUID(),
  name: '',
  rate: 0,
  unit: 'cash',
  unitValue: 1,
  stackGroup: 'bonus',
  match: {},
});

type Part =
  | 'dates'
  | 'weekdays'
  | 'region'
  | 'place'
  | 'tool'
  | 'minimum'
  | 'target'
  | 'requirement'
  | 'cap'
  | 'stack'
  | 'exclude'
  | 'plan';

const optionalParts: { part: Part; label: string }[] = [
  { part: 'weekdays', label: '限定星期' },
  { part: 'dates', label: '活動期間' },
  { part: 'region', label: '國內或海外' },
  { part: 'minimum', label: '單筆門檻' },
  { part: 'target', label: '累積金額或筆數' },
  { part: 'requirement', label: '登錄等條件' },
  { part: 'exclude', label: '排除項目' },
  { part: 'plan', label: '切換方案' },
];

export function RuleDialog({ card, rule, names, busy, error, onClose, onSave }: RuleDialogProps) {
  const { channels, categories, tools } = names;
  const today = todayInTaipei();
  const [draft, setDraft] = useState(() => rule ?? createRule());
  const [rate, setRate] = useState(rule ? String(rule.rate) : '');
  const [unitValue, setUnitValue] = useState(String(draft.unitValue));
  const [cap, setCap] = useState(card.caps.find((item) => item.id === rule?.capId));
  const [sharesValue, setSharesValue] = useState(false);
  const [active, setActive] = useState<Part | null>(null);
  const [planPolicy, setPlanPolicy] = useState(card.planPolicy);
  const update = (changes: Partial<RewardRule>) => setDraft((value) => ({ ...value, ...changes }));
  const { match, spendTarget, requirement } = draft;
  const updateTarget = (changes: Partial<SpendTarget>) => {
    update({ spendTarget: { amount: 0, period: 'month', ...spendTarget, ...changes } });
  };
  const updateMatch = (changes: Partial<RewardMatcher>) => update({ match: { ...match, ...changes } });
  const choice = (field: Exclude<keyof RewardMatcher, 'weekdays' | 'region'>) => ({
    multiple: true,
    value: match[field] ?? [],
    onChange: (value: string[]) => updateMatch({ [field]: value.length ? value : undefined }),
  });
  const sharedBy = (id: string) => card.rules.filter((item) => item.capId === id && item.id !== draft.id).map((item) => item.name);
  const cardTools = tools.filter((tool) => sourcesOf(tool).includes(card.kind));
  const periods = allPeriods.filter(({ value }) => card.kind === 'card' || value !== 'statement');

  const selectCap = (value: string) => {
    if (!value) return setCap(undefined);
    setCap(
      card.caps.find((item) => item.id === value) ?? { id: crypto.randomUUID(), limit: 0, basis: 'reward', period: 'month' },
    );
  };

  const result = { ...draft, rate: Number(rate) || 0, unitValue: Number(unitValue) || 0, capId: cap?.id, spendTarget: spendTarget?.amount || spendTarget?.count ? spendTarget : undefined };
  const differs = (item: RewardRule) => item.id !== draft.id && item.unit === draft.unit && item.unitValue !== result.unitValue;
  const differing = result.unitValue > 0 && draft.unit !== 'cash' ? card.rules.filter(differs).length : 0;
  const phrases = describeParts(result, names);
  const stackName = { base: '算基本回饋', bonus: '和其他加碼取最高' }[draft.stackGroup] ?? '和其他回饋相加';
  const missing = optionalParts.filter(({ part }) => !phrases[part] && part !== active);
  const samples = sampleAmounts.map((amount) => {
    const [line] = calculateRewards(
      { ...card, rules: [{ ...sampleRule, rate: result.rate, unit: result.unit, unitValue: result.unitValue, capId: cap?.id }], caps: cap ? [cap] : [] },
      { amount, date: today, paymentToolId: '', overseas: false },
    );
    return { amount, units: line?.units ?? 0, value: line?.amount ?? 0 };
  });
  const highest = Math.max(1, ...samples.map((sample) => sample.units));

  const phrase = (part: Part, text: string, empty = false) => (
    <button
      type="button"
      aria-expanded={active === part}
      data-empty={empty || undefined}
      onClick={() => setActive(active === part ? null : part)}
      className="phrase mx-0.5 rounded px-1.5 py-1 text-left font-bold leading-snug"
    >
      {text}
    </button>
  );
  const optional = (part: Part) => (phrases[part] || active === part) && phrase(part, phrases[part] || '請設定', !phrases[part]);

  const editors: Record<Part, ReactNode> = {
    tool: (
      <Choice legend="付款方式" options={cardTools} {...choice('paymentToolIds')} />
    ),
    place: (
      <>
        <ChannelsField label="通路" channels={channels} categories={categories} {...choice('channelIds')} />
        <Choice legend="通路類別" options={categoryOptions(categories)} {...choice('categoryIds')} />
        <p className="text-xs text-muted">通路和類別符合其中一個即可,選上層類別會包含底下的子類別。沒有選取代表不限制。</p>
      </>
    ),
    region: (
      <Choice
        legend="地區"
        options={[
          { id: '', name: '不限' },
          { id: 'domestic', name: '國內' },
          { id: 'overseas', name: '海外' },
        ]}
        value={[match.region ?? '']}
        onChange={([region]) => updateMatch({ region: (region || undefined) as RewardMatcher['region'] })}
      />
    ),
    cap: (
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="回饋上限"
          value={cap ? (card.caps.some((item) => item.id === cap.id) ? cap.id : 'new') : ''}
          options={[
            { value: '', label: '無上限' },
            ...card.caps.map(({ id }) => ({
              value: id,
              label: sharedBy(id).length ? `與「${sharedBy(id).join('、')}」共用` : '目前的上限',
            })),
            { value: 'new', label: '新的上限' },
          ]}
          onChange={selectCap}
        />
        {cap && (
          <>
            <SelectField
              label="上限算法"
              value={cap.basis}
              options={[
                { value: 'reward', label: '最多回饋多少' },
                { value: 'spend', label: '消費多少以內' },
              ]}
              onChange={(basis) => setCap({ ...cap, basis })}
            />
            <TextField
              label={cap.basis === 'spend' ? '消費額度(元)' : `最多回饋(${unitNames[draft.unit]})`}
              type="number"
              required
              min={1}
              value={cap.limit || ''}
              onChange={(e) => setCap({ ...cap, limit: Number(e.target.value) })}
            />
            <SelectField label="計算週期" value={cap.period} options={periods} onChange={(period: RewardCap['period']) => setCap({ ...cap, period })} />
          </>
        )}
      </div>
    ),
    dates: (
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <DateField label="開始日" clearable value={draft.startDate ?? ''} onChange={(date) => update({ startDate: date || undefined })} />
        <DateField label="結束日" clearable min={draft.startDate} value={draft.endDate ?? ''} onChange={(date) => update({ endDate: date || undefined })} />
      </div>
    ),
    weekdays: (
      <Choice
        legend="限定星期"
        multiple
        options={weekdays.map((name, day) => ({ id: String(day), name }))}
        value={(match.weekdays ?? []).map(String)}
        onChange={(days) => updateMatch({ weekdays: days.length ? days.map(Number).sort() : undefined })}
      />
    ),
    requirement: (
      <>
        <SelectField
          label="登錄、自動扣繳等條件"
          value={draft.requirement?.period ?? ''}
          options={[{ value: '', label: '不需要' }, ...periods.map(({ value, label }) => ({ value, label: `${label}確認一次` }))]}
          onChange={(period) => update({ requirement: period ? { ...requirement, period, metIn: [] } : undefined })}
        />
        {requirement && (
          <>
            <TextField
              label="登錄網址"
              type="url"
              pattern="https?://.+"
              maxLength={500}
              value={requirement.url ?? ''}
              onChange={(e) => update({ requirement: { ...requirement, url: e.target.value || undefined } })}
            />
            <CheckField
              label={`${currentPeriodNames[requirement.period]}已達成`}
              checked={isRequirementMet(draft, card.statementDay, today)}
              onChange={(e) => update(setRequirementMet(draft, card.statementDay, today, e.target.checked))}
            />
          </>
        )}
      </>
    ),
    target: (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="累積消費滿(元)"
            type="number"
            min={1}
            value={spendTarget?.amount || ''}
            onChange={(e) => updateTarget({ amount: Number(e.target.value) })}
          />
          <TextField
            label="累積筆數滿(筆)"
            type="number"
            min={1}
            max={1000}
            value={spendTarget?.count ?? ''}
            onChange={(e) => updateTarget({ count: Number(e.target.value) || undefined })}
          />
          {spendTarget && (
            <>
              <TextField
                label="每筆至少(元)"
                type="number"
                min={1}
                value={spendTarget.minPurchase ?? ''}
                onChange={(e) => updateTarget({ minPurchase: Number(e.target.value) || undefined })}
              />
              <SelectField label="累積週期" options={periods} value={spendTarget.period} onChange={(period) => updateTarget({ period })} />
              <SelectField
                label="計算範圍"
                options={[
                  { value: 'card', label: '這張卡的所有消費' },
                  { value: 'rule', label: '只算符合這條規則的消費' },
                ]}
                value={spendTarget.scope ?? 'card'}
                onChange={(scope) => updateTarget({ scope: scope === 'rule' ? scope : undefined })}
              />
            </>
          )}
        </div>
        <p className="text-xs text-muted">金額和筆數都有填時,兩項都要達成。達標後整期都有回饋。</p>
      </>
    ),
    minimum: (
      <TextField
        label="單筆最低消費(元)"
        type="number"
        min={0}
        value={draft.minAmount ?? ''}
        onChange={(e) => update({ minAmount: e.target.value ? Number(e.target.value) : undefined })}
      />
    ),
    stack: (
      <SelectField
        label="和其他規則如何計算"
        value={draft.stackGroup === draft.id ? 'separate' : draft.stackGroup}
        options={[
          { value: 'base', label: '基本回饋' },
          { value: 'bonus', label: '加碼,多個符合時取最高' },
          { value: 'separate', label: '加碼,與其他回饋相加' },
        ]}
        onChange={(group) => update({ stackGroup: group === 'separate' ? draft.id : group })}
      />
    ),
    exclude: (
      <>
        <Choice legend="排除付款方式" options={cardTools} {...choice('excludedPaymentToolIds')} />
        <ChannelsField label="排除通路" channels={channels} categories={categories} {...choice('excludedChannelIds')} />
        <Choice legend="排除類別" options={categoryOptions(categories)} {...choice('excludedCategoryIds')} />
      </>
    ),
    plan: (
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="所屬方案"
          hint="適用需要切換方案的卡片"
          maxLength={50}
          value={draft.planId ?? ''}
          onChange={(e) => update({ planId: e.target.value || undefined })}
        />
        {draft.planId && (
          <SelectField
            label="方案認定方式"
            value={planPolicy}
            options={[
              { value: 'daily', label: '依消費當天的方案' },
              { value: 'month-end', label: '依當月最後一次設定' },
            ]}
            onChange={setPlanPolicy}
          />
        )}
      </div>
    ),
  };

  return (
    <FormDialog
      title={rule ? '編輯回饋規則' : '新增回饋規則'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={() => {
        const saved = applyRule(card, result, draft.id, cap);
        const rules = sharesValue && differing > 0 ? saved.rules.map((item) => (differs(item) ? { ...item, unitValue: result.unitValue } : item)) : saved.rules;
        onSave({ ...saved, rules, planPolicy });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <TextField label="活動名稱" required maxLength={100} value={draft.name} onChange={(e) => update({ name: e.target.value })} />
        <TextField label="回饋率 %" type="number" required min={0} max={100} step={0.01} value={rate} onChange={(e) => setRate(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="回饋類型"
          options={units}
          value={draft.unit}
          onChange={(unit) => {
            update({ unit });
            setUnitValue(String(card.rules.find((item) => item.unit === unit)?.unitValue ?? defaultUnitValues[unit]));
            setSharesValue(false);
          }}
        />
        {draft.unit !== 'cash' && (
          <TextField
            label={`每${unitNames[draft.unit]}價值(元)`}
            hint={draft.unit === 'mile' ? '20 元 1 哩,回饋率填 5' : undefined}
            type="number"
            required
            min={0.01}
            step={0.01}
            value={unitValue}
            onChange={(e) => {
              setUnitValue(e.target.value);
              setSharesValue(true);
            }}
          />
        )}
      </div>
      {differing > 0 && (
        <CheckField
          label={`這張卡另外 ${differing} 條${unitLabels[draft.unit]}規則也改成這個價值`}
          checked={sharesValue}
          onChange={(e) => setSharesValue(e.target.checked)}
        />
      )}

      <div className="flex flex-wrap items-center gap-y-2 border-y border-ink py-4 text-lg">
        {optional('dates')}
        {optional('weekdays')}
        {optional('region')}在{phrase('place', phrases.place || '所有通路', !phrases.place)}用
        {phrase('tool', phrases.tool || '任何方式', !phrases.tool)}付款,
        {optional('minimum')}
        {optional('target')}
        {optional('requirement')}
        <span className="mx-1">
          回饋 {result.rate}% {unitLabels[draft.unit]}
        </span>
        {phrase('cap', cap?.limit ? describeCap(cap, draft.unit) : cap ? '請填上限' : '沒有上限', !cap)}
        {phrase('stack', stackName)}
        {optional('exclude')}
        {optional('plan')}
      </div>

      {active && (
        <div key={active} className="rise space-y-4 border-l-4 border-marker pl-4">
          {editors[active]}
        </div>
      )}

      {missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">再加一個條件</span>
          {missing.map(({ part, label }) => (
            <Button key={part} onClick={() => setActive(part)}>
              <Plus size={14} aria-hidden />
              {label}
            </Button>
          ))}
        </div>
      )}

      <section aria-live="polite">
        <h3 className="border-b-2 border-ink pb-2 text-sm font-bold">符合條件時會得到</h3>
        <ul className="font-figure">
          {samples.map(({ amount, units: earned, value }) => (
            <li key={amount} className="grid min-h-8 grid-cols-[4.5rem_minmax(0,1fr)_7rem] items-center gap-3">
              <span>刷 {formatAmount(amount)}</span>
              <span className="h-2 bg-line">
                <span className="block h-full bg-ink transition-[width] duration-700" style={{ width: `${(earned / highest) * 100}%` }} />
              </span>
              <span className="text-right font-bold">
                {formatAmount(earned)} {unitNames[draft.unit]}
                {draft.unit !== 'cash' && <span className="font-normal text-muted"> ≈ {formatAmount(value)} 元</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {rule && (
        <Button variant="danger" disabled={busy} onClick={() => onSave(applyRule(card, null, rule.id))}>
          刪除規則
        </Button>
      )}
    </FormDialog>
  );
}
