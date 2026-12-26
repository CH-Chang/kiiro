import type { Channel } from '@kiiro/core';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useCategories } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { Choice } from '../../shared/ui/Choice.js';
import { Plus } from '../../shared/ui/icons.js';
import { ChannelPicker } from '../channels/ChannelPicker.js';
import { shortlist } from './shortlist.js';

const shortlistSize = 6;

interface ChannelFieldProps {
  channels: Channel[];
  selectedId: string | null;
  fromGoogle: boolean;
  onSelect: (channelId: string | null) => void;
  onAdd: () => void;
}

export function ChannelField({ channels, selectedId, fromGoogle, onSelect, onAdd }: ChannelFieldProps) {
  const { data: categories = [] } = useCategories();
  const [picking, setPicking] = useState(false);
  return (
    <>
      <Choice
        legend="通路"
        hideLegend
        options={[{ id: '', name: '未分類' }, ...shortlist(channels, selectedId, shortlistSize)]}
        value={[selectedId ?? '']}
        onChange={([channelId]) => onSelect(channelId || null)}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        {channels.length > shortlistSize && <Button onClick={() => setPicking(true)}>全部 {channels.length} 個通路</Button>}
        <Button variant="quiet" onClick={onAdd}>
          <Plus size={16} aria-hidden />
          新增通路
        </Button>
        <Link to="/channels" className="py-1 text-xs text-muted underline">
          管理通路
        </Link>
        {fromGoogle && (
          <span translate="no" className="whitespace-nowrap font-[Roboto,sans-serif] text-xs text-[#5e5e5e] dark:text-white">
            Google Maps
          </span>
        )}
      </div>
      {picking && (
        <ChannelPicker
          channels={channels}
          categories={categories}
          value={selectedId ? [selectedId] : []}
          onChange={([channelId]) => onSelect(channelId)}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}
