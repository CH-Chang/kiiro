import { addDays, periodRange, statementKey, todayInTaipei, type Card } from '@kiiro/core';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { TextField } from '../../shared/ui/Field.js';
import { toInput } from './card-input.js';
import { kindNames } from './kind-names.js';
import type { CardSecrets } from './card-secrets.js';
import { secretStore, useCardSecrets } from './use-card-secrets.js';

interface MyCardDialogProps {
  card: Card;
  onClose: () => void;
  onSaved: () => void;
}

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export function MyCardDialog(props: MyCardDialogProps) {
  const secrets = useCardSecrets([props.card]);
  if (secrets.isPending) return null;
  return <MyCardForm {...props} secrets={secrets.data?.get(props.card.id)} />;
}

function MyCardForm({ card, secrets, onClose, onSaved }: MyCardDialogProps & { secrets?: CardSecrets }) {
  const client = useQueryClient();
  const isAccount = card.kind === 'account';
  const [statementDay, setStatementDay] = useState(String(card.statementDay));
  const [postingDays, setPostingDays] = useState(String(card.postingDays ?? 0));
  const [note, setNote] = useState(card.note);
  const [secret, setSecret] = useState(secrets ?? { lastFour: '', expiry: '' });

  const saving = useAction(async (api) => {
    const timing = { statementDay: Number(statementDay), postingDays: Number(postingDays) };
    const saved = await api.cards.update(card.id, { ...toInput(card), ...timing, note, owned: true });
    if ((saved.postingDays ?? 0) !== timing.postingDays) throw new Error('伺服器版本過舊,入帳天數沒有儲存。請更新伺服器。');
    const postingDaysBefore = card.postingDays ?? 0;
    if (timing.statementDay !== card.statementDay || timing.postingDays !== postingDaysBefore) {
      const { from } = periodRange(statementKey(todayInTaipei(), timing.statementDay), timing.statementDay);
      await api.transactions.recalculate(card.id, addDays(from, -Math.max(timing.postingDays, postingDaysBefore)));
    }
    await secretStore.write(card.id, secret);
    await client.invalidateQueries({ queryKey: ['card-secrets'], refetchType: 'all' });
  }, onSaved);

  return (
    <FormDialog
      title={card.owned ? `編輯我的${kindNames[card.kind]}` : '加入我的卡片'}
      submitLabel={card.owned ? '儲存' : '加入'}
      busy={saving.isPending}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      <p className="font-medium">
        {card.bankName} {card.name}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {!isAccount && (
          <>
            <TextField
              label="每月結帳日"
              type="number"
              min={1}
              max={31}
              required
              value={statementDay}
              onChange={(e) => setStatementDay(e.target.value)}
            />
            <TextField
              label="刷卡後通常幾天入帳"
              type="number"
              min={0}
              max={60}
              required
              value={postingDays}
              onChange={(e) => setPostingDays(e.target.value)}
            />
          </>
        )}
        <TextField label="備註" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {!isAccount && (
        <>
          <p className="text-xs text-muted">帳單依入帳日計算。記帳時可以填實際入帳日,沒填就用這個天數預估。</p>
          <fieldset className="space-y-3 rounded-xl bg-sunken p-4">
            <legend className="sr-only">只存在這台裝置的資料</legend>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="卡號末四碼"
                inputMode="numeric"
                autoComplete="off"
                pattern="\d{4}"
                title="請輸入 4 位數字"
                maxLength={4}
                value={secret.lastFour}
                onChange={(e) => setSecret({ ...secret, lastFour: e.target.value.replace(/\D/g, '') })}
              />
              <TextField
                label="到期月/年"
                inputMode="numeric"
                autoComplete="off"
                placeholder="MM/YY"
                pattern="(0[1-9]|1[0-2])/\d{2}"
                title="請輸入 MM/YY"
                value={secret.expiry}
                onChange={(e) => setSecret({ ...secret, expiry: formatExpiry(e.target.value) })}
              />
            </div>
            <p className="text-sm text-muted">加密後只存在這台裝置,用來提醒你換卡。請勿輸入完整卡號或安全碼。</p>
          </fieldset>
        </>
      )}
    </FormDialog>
  );
}
