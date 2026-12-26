import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { isNative, PaymentNotifications, type PaymentRule } from '../../platform/native-plugins.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { SwitchField } from '../../shared/ui/Field.js';
import { Pencil, Plus } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';
import { defaultPatterns, presetRules } from './presets.js';
import { PaymentRuleDialog } from './PaymentRuleDialog.js';

export default function PaymentNotificationsPanel() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ['payment-notifications'] });
  const [editing, setEditing] = useState<PaymentRule | null>(null);
  const status = useQuery({ queryKey: ['payment-notifications', 'status'], queryFn: () => PaymentNotifications.status() });
  const saved = useQuery({ queryKey: ['payment-notifications', 'rules'], queryFn: () => PaymentNotifications.getRules() });
  const rules = saved.data ? (saved.data.rules ?? presetRules) : [];

  const saving = useMutation({
    mutationFn: (next: PaymentRule[]) => PaymentNotifications.setRules({ rules: next }),
    onSuccess: async () => {
      await refresh();
      setEditing(null);
    },
  });
  const allowing = useMutation({ mutationFn: () => PaymentNotifications.allowPrompts({ openSettings: true }), onSuccess: refresh });

  useEffect(() => {
    const onReturn = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, []);

  const replace = (rule: PaymentRule) =>
    saving.mutate(rules.some((item) => item.id === rule.id) ? rules.map((item) => (item.id === rule.id ? rule : item)) : [...rules, rule]);

  return (
    <Panel
      title="監聽規則"
      action={
        <Button
          onClick={() =>
            setEditing({
              ...defaultPatterns,
              id: crypto.randomUUID(),
              name: '',
              packageName: '',
              paymentToolId: 'physical-card',
              enabled: true,
            })
          }
        >
          <Plus size={16} aria-hidden />
          新增規則
        </Button>
      }
    >
      <div className="space-y-4 text-sm">
        <p>收到付款通知時,詢問要不要記錄。通知只在這台裝置上比對,不會上傳。</p>
        {!isNative && (
          <p className="border-l-4 border-marker pl-4">
            目前是網頁預覽,可以編輯與測試規則,但收不到手機通知。設定只存在這個瀏覽器。
          </p>
        )}
        {isNative && status.data && !status.data.listening && (
          <div className="border-l-4 border-marker pl-4">
            <p className="mb-2">請在系統設定允許 KIIRO 讀取通知。只會處理下方已啟用的 App。</p>
            <Button variant="primary" onClick={() => PaymentNotifications.openListenerSettings()}>
              開啟通知存取設定
            </Button>
          </div>
        )}
        {isNative && status.data && !status.data.canPrompt && (
          <div className="border-l-4 border-marker pl-4">
            <p className="mb-2">KIIRO 需要通知權限,才能詢問你。</p>
            <Button onClick={() => allowing.mutate()} busy={allowing.isPending}>
              允許 KIIRO 傳送通知
            </Button>
          </div>
        )}
        <ul className="divide-y divide-line">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <SwitchField
                  label={rule.name}
                  checked={rule.enabled}
                  disabled={saving.isPending}
                  onChange={(event) => replace({ ...rule, enabled: event.target.checked })}
                />
              </div>
              <IconButton label={`編輯 ${rule.name}`} onClick={() => setEditing(rule)}>
                <Pencil size={15} />
              </IconButton>
            </li>
          ))}
        </ul>
        <ErrorNote error={status.error ?? saved.error ?? saving.error ?? allowing.error} />
      </div>
      {editing && (
        <PaymentRuleDialog
          rule={editing}
          busy={saving.isPending}
          error={saving.error}
          onClose={() => setEditing(null)}
          onSave={replace}
          onDelete={
            rules.some((rule) => rule.id === editing.id)
              ? () => saving.mutate(rules.filter((rule) => rule.id !== editing.id))
              : undefined
          }
        />
      )}
    </Panel>
  );
}
