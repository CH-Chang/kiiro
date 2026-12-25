import { addDays, periodRange, statementKey, todayInTaipei, type Card, type CardInput } from '@kiiro/core';
import { useState, type ChangeEvent } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ImageField, SelectField, TextField } from '../../shared/ui/Field.js';
import { readCardImage } from './card-image.js';
import { kindNames } from './kind-names.js';

interface CardFormDialogProps {
  initial: CardInput;
  card?: Card;
  onClose: () => void;
  onSaved: (card: Card) => void;
}

export function CardFormDialog({ initial, card, onClose, onSaved }: CardFormDialogProps) {
  const [form, setForm] = useState(initial);
  const [imageError, setImageError] = useState<Error | null>(null);
  const isAccount = form.kind === 'account';
  const update = (changes: Partial<CardInput>) => setForm((value) => ({ ...value, ...changes }));

  const saving = useAction(async (api) => {
    const saved = await (card ? api.cards.update(card.id, form) : api.cards.create(form));
    if (isAccount && saved.kind !== 'account') {
      if (!card) await api.cards.delete(saved.id);
      throw new Error('伺服器版本過舊,不支援帳戶。請更新伺服器。');
    }
    if (card && form.rounding !== card.rounding) {
      const { from } = periodRange(statementKey(todayInTaipei(), card.statementDay), card.statementDay);
      await api.transactions.recalculate(card.id, form.rounding.endsWith('-statement') ? from : addDays(from, -(card.postingDays ?? 0)));
    }
    return saved;
  }, onSaved);

  const pickImage = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    if (!file) return;
    setImageError(null);
    await readCardImage(file).then((imageUrl) => update({ imageUrl }), setImageError);
  };

  return (
    <FormDialog
      title={`${card ? '編輯' : '新增'}${kindNames[form.kind]}`}
      submitLabel="儲存"
      busy={saving.isPending}
      error={saving.error ?? imageError}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={isAccount ? '支付業者或銀行' : '銀行'}
          placeholder={isAccount ? '例如 iPASS MONEY' : undefined}
          required
          maxLength={50}
          value={form.bankName}
          onChange={(e) => update({ bankName: e.target.value })}
        />
        <TextField
          label={isAccount ? '帳戶名稱' : '卡片名稱'}
          placeholder={isAccount ? '例如 連結台新帳戶' : undefined}
          required
          maxLength={100}
          value={form.name}
          onChange={(e) => update({ name: e.target.value })}
        />
        <SelectField
          label="回饋尾數"
          value={form.rounding}
          options={[
            { value: 'round', label: '每筆四捨五入' },
            { value: 'floor', label: '每筆無條件捨去' },
            { value: 'round-statement', label: '整期加總後四捨五入' },
            { value: 'floor-statement', label: '整期加總後無條件捨去' },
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
      <ImageField label={isAccount ? '圖片' : '卡面圖片'} preview={form.imageUrl} onChange={pickImage} />
    </FormDialog>
  );
}
