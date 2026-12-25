import type { Category, Channel } from '@kiiro/core';
import { useState, type KeyboardEvent } from 'react';
import { Button } from '../../shared/ui/Button.js';
import { Choice, optionClass } from '../../shared/ui/Choice.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { TextField } from '../../shared/ui/Field.js';
import { ChannelGroups } from './ChannelGroups.js';

interface ChannelPickerProps {
  channels: Channel[];
  categories: Category[];
  value: readonly string[];
  multiple?: boolean;
  onChange: (value: string[]) => void;
  onClose: () => void;
}

const keepFormOpen = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
};

export function ChannelPicker({ channels, categories, value, multiple, onChange, onClose }: ChannelPickerProps) {
  const [search, setSearch] = useState('');
  const pick = (channelId: string) => {
    onChange([channelId]);
    onClose();
  };
  return (
    <Dialog title="挑選通路" wide onClose={onClose}>
      <div className="space-y-4" onKeyDown={keepFormOpen}>
        <TextField
          label="搜尋通路"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <ChannelGroups channels={channels} categories={categories} search={search} selected={value}>
          {(items, category) =>
            multiple ? (
              <Choice legend={category.name} hideLegend multiple options={items} value={value} onChange={onChange} />
            ) : (
              <div className="flex flex-wrap gap-2">
                {items.map(({ id, name }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={value.includes(id)}
                    onClick={() => pick(id)}
                    className={`${optionClass} aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-paper`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )
          }
        </ChannelGroups>
        {multiple && (
          <Button variant="primary" className="w-full" onClick={onClose}>
            完成
          </Button>
        )}
      </div>
    </Dialog>
  );
}

const previewLimit = 8;

interface ChannelsFieldProps extends Pick<ChannelPickerProps, 'channels' | 'categories' | 'value' | 'onChange'> {
  label: string;
}

export function ChannelsField({ label, channels, categories, value, onChange }: ChannelsFieldProps) {
  const [picking, setPicking] = useState(false);
  const names = channels.filter((channel) => value.includes(channel.id)).map((channel) => channel.name);
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button disabled={!channels.length} onClick={() => setPicking(true)}>
          {channels.length ? '挑選通路' : '尚未建立通路'}
        </Button>
        {names.length > 0 && (
          <span className="min-w-0 flex-1 text-sm text-muted">
            {names.slice(0, previewLimit).join('、')}
            {names.length > previewLimit && ` 等 ${names.length} 個`}
          </span>
        )}
      </div>
      {picking && (
        <ChannelPicker
          multiple
          channels={channels}
          categories={categories}
          value={value}
          onChange={onChange}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}
