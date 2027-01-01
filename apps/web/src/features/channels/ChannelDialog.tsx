import { fallbackCategoryId, type Channel, type Region } from '@kiiro/core';
import { useState } from 'react';
import { useAction, useCategories } from '../../shared/queries.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { categoryOptions, regionNames } from './category-options.js';

interface ChannelDialogProps {
  channel?: Channel;
  onClose: () => void;
  onSaved: (channel: Channel) => void;
}

export function ChannelDialog({ channel, onClose, onSaved }: ChannelDialogProps) {
  const { data: categories = [] } = useCategories();
  const [name, setName] = useState(channel?.name ?? '');
  const [categoryId, setCategoryId] = useState(channel?.categoryId ?? fallbackCategoryId);
  const [region, setRegion] = useState<Region | ''>(channel?.region ?? '');
  const saving = useAction((api) => api.channels.save({ id: channel?.id, name, categoryId, region: region || null }), onSaved);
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
        options={categoryOptions(categories).map(({ id, name }) => ({ value: id, label: name }))}
        value={categoryId}
        onChange={setCategoryId}
      />
      <SelectField
        label="消費地區"
        hint="選了國內或海外,記帳時會自動帶入「海外消費」,每筆仍可修改"
        options={[
          { value: '', label: '不固定' },
          { value: 'domestic', label: regionNames.domestic },
          { value: 'overseas', label: regionNames.overseas },
        ]}
        value={region}
        onChange={setRegion}
      />
    </FormDialog>
  );
}
