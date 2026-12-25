import type { Card, CardInput } from '@kiiro/core';
import { useState, type ChangeEvent } from 'react';
import { useAction } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ImageField, SelectField, TextField } from '../../shared/ui/Field.js';
import { readCardImage } from './card-image.js';

interface CardFormDialogProps {
  initial: CardInput;
  card?: Card;
  onClose: () => void;
  onSaved: (card: Card) => void;
}

export function CardFormDialog({ initial, card, onClose, onSaved }: CardFormDialogProps) {
  const [form, setForm] = useState(initial);
  const [imageError, setImageError] = useState<Error | null>(null);
  const update = (changes: Partial<CardInput>) => setForm((value) => ({ ...value, ...changes }));

  const saving = useAction((api) => (card ? api.cards.update(card.id, form) : api.cards.create(form)), onSaved);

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
    </FormDialog>
  );
}
