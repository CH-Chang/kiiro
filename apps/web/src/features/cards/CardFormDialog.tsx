import type { Card, CardInput } from '@kiiro/core';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { CheckField, ImageField, SelectField, TextField } from '../../shared/ui/Field.js';
import type { CardSecrets } from './card-secrets.js';
import { readCardImage } from './card-image.js';
import { secretStore } from './use-card-secrets.js';

interface CardFormDialogProps {
  initial: CardInput;
  card?: Card;
  secrets?: CardSecrets;
  onClose: () => void;
  onSaved: (card: Card) => void;
}

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export function CardFormDialog({ initial, card, secrets, onClose, onSaved }: CardFormDialogProps) {
  const client = useQueryClient();
  const [form, setForm] = useState(initial);
  const [secret, setSecret] = useState(secrets ?? { lastFour: '', expiry: '' });
  const [imageError, setImageError] = useState<Error | null>(null);
  const update = (changes: Partial<CardInput>) => setForm((value) => ({ ...value, ...changes }));

  const saving = useAction(
    async (api) => {
      const saved = card ? await api.cards.update(card.id, form) : await api.cards.create(form);
      if (form.owned) await secretStore.write(saved.id, secret);
      await client.invalidateQueries({ queryKey: ['card-secrets'] });
      return saved;
    },
    onSaved,
  );

  const pickImage = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    if (!file) return;
    setImageError(null);
    await readCardImage(file).then((imageUrl) => update({ imageUrl }), setImageError);
  };

  return (
    <FormDialog
      title={card ? '編輯卡片' : '新增卡片'}
      submitLabel="儲存"
      busy={saving.isPending}
      error={saving.error ?? imageError}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="銀行" required maxLength={50} value={form.bankName} onChange={(e) => update({ bankName: e.target.value })} />
        <TextField label="卡片名稱" required maxLength={100} value={form.name} onChange={(e) => update({ name: e.target.value })} />
        <SelectField
          label="回饋尾數"
          value={form.rounding}
          options={[
            { value: 'round', label: '四捨五入' },
            { value: 'floor', label: '無條件捨去' },
          ]}
          onChange={(rounding) => update({ rounding })}
        />
        <TextField
          label="海外手續費 %"
          type="number"
          required
          min={0}
          max={20}
          step={0.01}
          value={form.overseasFeeRate}
          onChange={(e) => update({ overseasFeeRate: Number(e.target.value) })}
        />
      </div>
      <ImageField label="卡面圖片" preview={form.imageUrl} onChange={pickImage} />
      <CheckField label="我有這張卡" checked={form.owned} onChange={(e) => update({ owned: e.target.checked, statementDay: initial.statementDay })} />
      {form.owned && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="每月結帳日"
              type="number"
              min={1}
              max={31}
              required
              value={form.statementDay || ''}
              onChange={(e) => update({ statementDay: Number(e.target.value) })}
            />
            <TextField label="備註" maxLength={200} value={form.note} onChange={(e) => update({ note: e.target.value })} />
          </div>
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
