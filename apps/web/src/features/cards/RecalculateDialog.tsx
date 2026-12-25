import { periodRange, statementKey, todayInTaipei, type Card } from '@kiiro/core';
import { useState } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { DateField } from '../../shared/ui/Field.js';

export function RecalculateDialog({ card, onClose }: { card: Card; onClose: () => void }) {
  const [from, setFrom] = useState(
    () => periodRange(statementKey(todayInTaipei(), card.statementDay), card.statementDay).from,
  );
  const action = useAction((api) => api.transactions.recalculate(card.id, from), onClose);
  return (
    <FormDialog
      title="重新計算回饋"
      submitLabel="重新計算"
      busy={action.isPending}
      error={action.error}
      onClose={onClose}
      onSubmit={() => action.mutate()}
    >
      <p>用目前的規則,重算這張卡從這天起的所有支出。預設是本期帳單的第一天。</p>
      <DateField label="從哪天開始" value={from} onChange={setFrom} />
    </FormDialog>
  );
}
