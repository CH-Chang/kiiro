import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useId, useState } from 'react';
import { PaymentNotifications, type PaymentPatterns, type PaymentRule } from '../../platform/native-plugins.js';
import { usePaymentTools } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { MatchResult } from './MatchResult.js';

const example = '付款完成\n商店:街角超商\n金額:NT$185';

const patternFields: { key: keyof PaymentPatterns; label: string; hint: string; required?: boolean }[] = [
  { key: 'includePattern', label: '條件正則', hint: '符合才處理', required: true },
  { key: 'excludePattern', label: '排除正則', hint: '符合就略過,可留空' },
  { key: 'amountPattern', label: '金額正則', hint: '用括號圈出金額,例如 NT\\$([\\d,]+)', required: true },
  { key: 'itemPattern', label: '項目正則', hint: '用括號圈出店家或品項,可留空' },
];

interface PaymentRuleDialogProps {
  rule: PaymentRule;
  busy: boolean;
  error: Error | null;
  onClose: () => void;
  onSave: (rule: PaymentRule) => void;
  onDelete?: () => void;
}

export function PaymentRuleDialog({ rule, busy, error, onClose, onSave, onDelete }: PaymentRuleDialogProps) {
  const [draft, setDraft] = useState(rule);
  const [text, setText] = useState('');
  const textId = useId();
  const { data: tools = [] } = usePaymentTools();
  const { data: installed = [] } = useQuery({
    queryKey: ['payment-notifications', 'apps'],
    queryFn: async () => (await PaymentNotifications.apps()).apps.sort((a, b) => a.name.localeCompare(b.name)),
  });
  const samples = useQuery({
    queryKey: ['payment-notifications', 'samples'],
    queryFn: async () => (await PaymentNotifications.samples()).samples,
  });
  const { includePattern, excludePattern, amountPattern, itemPattern } = draft;
  const input = useDeferredValue(JSON.stringify({ includePattern, excludePattern, amountPattern, itemPattern, text }));
  const result = useQuery({
    queryKey: ['payment-notifications', 'match', input],
    queryFn: () => PaymentNotifications.match(JSON.parse(input)),
    enabled: Boolean(text && includePattern && amountPattern),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const update = (changes: Partial<PaymentRule>) => setDraft((value) => ({ ...value, ...changes }));
  const received = samples.data?.filter((sample) => sample.packageName === draft.packageName) ?? [];
  const missing = draft.packageName && !installed.some((app) => app.packageName === draft.packageName);

  return (
    <FormDialog
      title={onDelete ? '編輯通知規則' : '新增通知規則'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={() => onSave(draft)}
    >
      <TextField label="名稱" required maxLength={50} value={draft.name} onChange={(event) => update({ name: event.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="監聽的 App"
          value={draft.packageName}
          options={[
            ...(missing ? [{ value: draft.packageName, label: '尚未安裝' }] : []),
            ...installed.map((app) => ({ value: app.packageName, label: app.name })),
          ]}
          onChange={(packageName) => update({ packageName })}
        />
        <SelectField
          label="付款方式"
          value={draft.paymentToolId}
          options={tools.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(paymentToolId) => update({ paymentToolId })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {patternFields.map(({ key, ...field }) => (
          <TextField
            key={key}
            {...field}
            maxLength={500}
            spellCheck={false}
            autoCapitalize="off"
            className="control font-mono text-xs"
            value={draft[key]}
            onChange={(event) => update({ [key]: event.target.value })}
          />
        ))}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={textId} className="text-sm font-medium">
            測試通知內容
          </label>
          <button type="button" onClick={() => setText(example)} className="min-h-9 text-xs text-muted underline">
            填入範例
          </button>
        </div>
        <textarea
          id={textId}
          rows={4}
          placeholder="貼上通知內容,馬上看解析結果"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="control py-2 text-sm"
        />
        {received.length > 0 && (
          <ul aria-label="最近收到的通知" className="divide-y divide-line">
            {received.map((sample, index) => (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => setText(sample.text)}
                  className="line-clamp-2 min-h-11 w-full py-2 text-left text-xs hover:bg-ink/5"
                >
                  {sample.text}
                </button>
              </li>
            ))}
          </ul>
        )}
        {text && !result.error && result.data && (
          <MatchResult match={result.data} text={text} paymentToolId={draft.paymentToolId} />
        )}
        <ErrorNote error={result.error} />
      </div>
      {onDelete && (
        <Button variant="danger" disabled={busy} onClick={onDelete}>
          刪除規則
        </Button>
      )}
    </FormDialog>
  );
}
