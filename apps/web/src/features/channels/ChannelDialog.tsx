import { fallbackCategoryId, type Channel } from '@kiiro/core';
import { useState } from 'react';
import { useAction, useCategories } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';

interface ChannelDialogProps {
  channel?: Channel;
  onClose: () => void;
  onSaved: (channel: Channel) => void;
}

export function ChannelDialog({ channel, onClose, onSaved }: ChannelDialogProps) {
  const { data: categories = [] } = useCategories();
  const [name, setName] = useState(channel?.name ?? '');
  const [categoryId, setCategoryId] = useState(channel?.categoryId ?? fallbackCategoryId);
  const saving = useAction((api) => api.channels.save({ id: channel?.id, name, categoryId }), onSaved);
  return (
    <FormDialog
      title={channel ? '編輯通路' : '新增通路'}
      submitLabel="儲存"
      busy={saving.isPending}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      <TextField label="通路名稱" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
      <SelectField
        label="類別"
        options={categories.map(({ id, name }) => ({ value: id, label: name }))}
        value={categoryId}
        onChange={setCategoryId}
      />
    </FormDialog>
  );
}
