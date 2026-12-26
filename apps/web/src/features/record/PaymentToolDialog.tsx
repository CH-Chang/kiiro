import type { PaymentTool } from '@kiiro/core';
import { useState } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { TextField } from '../../shared/ui/Field.js';

export function PaymentToolDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (tool: PaymentTool) => void }) {
  const [name, setName] = useState('');
  const saving = useAction((api) => api.paymentTools.save({ name, needsCard: true }), onSaved);
  return (
    <FormDialog
      title="新增付款方式"
      submitLabel="新增"
      busy={saving.isPending}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      <TextField label="名稱" hint="記帳時會搭配信用卡使用" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
    </FormDialog>
  );
}
