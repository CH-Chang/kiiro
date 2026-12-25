import { useState, type FormEvent } from 'react';
import { useAction, usePaymentTools } from '../../shared/queries.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { TextField } from '../../shared/ui/Field.js';
import { Trash2 } from '../../shared/ui/icons.js';
import { Panel } from '../../shared/ui/Page.js';

export function PaymentToolsPanel() {
  const { data: tools = [] } = usePaymentTools();
  const [name, setName] = useState('');
  const adding = useAction((api) => api.paymentTools.save({ name, needsCard: true }), () => setName(''));
  const removing = useAction((api, id: string) => api.paymentTools.delete(id));
  const custom = tools.filter((tool) => tool.userId);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    adding.mutate();
  };

  return (
    <Panel title="自訂付款方式">
      {custom.length > 0 && (
        <ul className="mb-3 divide-y divide-line">
          {custom.map((tool) => (
            <li key={tool.id} className="flex items-center justify-between text-sm">
              {tool.name}
              <IconButton label={`刪除 ${tool.name}`} disabled={removing.isPending} onClick={() => removing.mutate(tool.id)}>
                <Trash2 size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3">
        <TextField label="名稱" hint="記帳時會搭配信用卡使用" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
        <ErrorNote error={adding.error ?? removing.error} />
        <Button type="submit" busy={adding.isPending} disabled={!name.trim()}>
          新增
        </Button>
      </form>
    </Panel>
  );
}
