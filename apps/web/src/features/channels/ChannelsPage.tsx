import { fallbackCategoryId, presetCategories, rulesForChannel, todayInTaipei, type Card, type Category, type Channel } from '@kiiro/core';
import { Link } from '@tanstack/react-router';
import { Pencil, Plus, Trash2 } from '../../shared/ui/icons.js';
import { useState } from 'react';
import { useAction, useOwnedCards, useCategories, useChannels, usePaymentTools } from '../../shared/queries.js';
import { describeCap, describeRule } from '../cards/rule-text.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { CategoryIcon, categoryIconNames } from '../../shared/ui/CategoryIcon.js';
import { Choice } from '../../shared/ui/Choice.js';
import { Dialog, FormDialog } from '../../shared/ui/Dialog.js';
import { EmptyState, ErrorNote, QueryView } from '../../shared/ui/Feedback.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { Page, Panel } from '../../shared/ui/Page.js';

type OpenDialog = { type: 'channel'; channel?: Channel } | { type: 'delete' | 'rewards'; channel: Channel } | { type: 'categories' } | null;

export function ChannelsPage() {
  const channels = useChannels();
  const { data: categories = [] } = useCategories();
  const { data: cards = [] } = useOwnedCards();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const saving = useAction(
    (api, input: { id?: string; name: string; categoryId: string }) => api.channels.save(input),
    close,
  );
  const removing = useAction((api, id: string) => api.channels.delete(id), close);
  const keyword = search.trim().toLowerCase();

  return (
    <Page
      title="通路"
      actions={
        <>
          <Button onClick={() => setDialog({ type: 'categories' })}>管理類別</Button>
          <Button variant="primary" onClick={() => setDialog({ type: 'channel' })}>
            <Plus size={18} aria-hidden />
            新增通路
          </Button>
        </>
      }
    >
      <QueryView query={channels}>
        {(list) =>
          list.length ? (
            <>
              <TextField label="搜尋通路" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
              <div className="grid gap-5 md:grid-cols-2">
                {categories.map((category) => {
                  const items = list.filter(
                    (channel) => channel.categoryId === category.id && channel.name.toLowerCase().includes(keyword),
                  );
                  if (!items.length) return null;
                  return (
                    <Panel key={category.id} title={category.name}>
                      <ul className="divide-y divide-line">
                        {items.map((channel) => (
                          <li key={channel.id} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => setDialog({ type: 'rewards', channel })}
                              className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg text-left hover:bg-sunken"
                            >
                              <CategoryIcon name={category.icon} />
                              <span className="truncate">{channel.name}</span>
                            </button>
                            <IconButton label={`編輯 ${channel.name}`} onClick={() => setDialog({ type: 'channel', channel })}>
                              <Pencil size={16} />
                            </IconButton>
                            <IconButton label={`刪除 ${channel.name}`} onClick={() => setDialog({ type: 'delete', channel })}>
                              <Trash2 size={16} />
                            </IconButton>
                          </li>
                        ))}
                      </ul>
                    </Panel>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState title="加入常去的店家,就能比較刷哪張卡回饋最高。" />
          )
        }
      </QueryView>

      {dialog?.type === 'channel' && (
        <ChannelDialog
          channel={dialog.channel}
          categories={categories}
          busy={saving.isPending}
          error={saving.error}
          onClose={close}
          onSave={saving.mutate}
        />
      )}
      {dialog?.type === 'rewards' && <RewardsDialog channel={dialog.channel} cards={cards} onClose={close} />}
      {dialog?.type === 'categories' && <CategoriesDialog categories={categories} onClose={close} />}
      {dialog?.type === 'delete' && (
        <FormDialog
          title={`刪除「${dialog.channel.name}」`}
          submitLabel="刪除"
          danger
          busy={removing.isPending}
          error={removing.error}
          onClose={close}
          onSubmit={() => removing.mutate(dialog.channel.id)}
        >
          <p>只適用於這個通路的回饋規則會一併刪除。已記錄的支出不受影響。</p>
        </FormDialog>
      )}
    </Page>
  );
}

interface ChannelDialogProps {
  channel?: Channel;
  categories: Category[];
  busy: boolean;
  error: Error | null;
  onClose: () => void;
  onSave: (input: { id?: string; name: string; categoryId: string }) => void;
}

function ChannelDialog({ channel, categories, busy, error, onClose, onSave }: ChannelDialogProps) {
  const [name, setName] = useState(channel?.name ?? '');
  const [categoryId, setCategoryId] = useState(channel?.categoryId ?? fallbackCategoryId);
  return (
    <FormDialog
      title={channel ? '編輯通路' : '新增通路'}
      submitLabel="儲存"
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={() => onSave({ id: channel?.id, name, categoryId })}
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

function RewardsDialog({ channel, cards, onClose }: { channel: Channel; cards: Card[]; onClose: () => void }) {
  const today = todayInTaipei();
  const { data: tools = [] } = usePaymentTools();
  const { data: categories = [] } = useCategories();
  const offers = cards
    .flatMap((card) => rulesForChannel(card, channel, today).map((rule) => ({ card, rule })))
    .sort((a, b) => b.rule.rate * b.rule.unitValue - a.rule.rate * a.rule.unitValue);
  return (
    <Dialog title={`${channel.name} 可用的回饋`} onClose={onClose}>
      {offers.length ? (
        <ul className="divide-y divide-line">
          {offers.map(({ card, rule }) => {
            const cap = card.caps.find((item) => item.id === rule.capId);
            return (
              <li key={rule.id}>
                <Link to="/cards/$cardId" params={{ cardId: card.id }} className="flex items-center gap-4 py-3">
                  <span className="w-16 shrink-0 text-xl font-bold">{rule.rate}%</span>
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {card.bankName} {card.name}
                    </span>
                    <span className="text-sm text-muted">
                      {[rule.name, describeRule(rule, { channels: [channel], categories, tools }), cap && describeCap(cap, rule.unit)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="目前沒有適用這裡的回饋規則" />
      )}
    </Dialog>
  );
}

const blankCategory = { name: '', icon: 'tag', color: 'stone' };

function CategoriesDialog({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [draft, setDraft] = useState<{ id?: string; name: string; icon: string; color: string }>(blankCategory);
  const saving = useAction((api) => api.channels.saveCategory(draft), () => setDraft(blankCategory));
  const removing = useAction((api, id: string) => api.channels.deleteCategory(id));
  const custom = categories.filter((category) => !presetCategories.some((preset) => preset.id === category.id));

  return (
    <FormDialog
      title="管理類別"
      submitLabel={draft.id ? '儲存變更' : '新增類別'}
      busy={saving.isPending}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => saving.mutate()}
    >
      {custom.length > 0 && (
        <ul className="divide-y divide-line">
          {custom.map((category) => (
            <li key={category.id} className="flex items-center gap-3">
              <CategoryIcon name={category.icon} />
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              <IconButton
                label={`編輯 ${category.name}`}
                onClick={() => setDraft({ id: category.id, name: category.name, icon: category.icon, color: category.color })}
              >
                <Pencil size={16} />
              </IconButton>
              <IconButton label={`刪除 ${category.name}`} disabled={removing.isPending} onClick={() => removing.mutate(category.id)}>
                <Trash2 size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <ErrorNote error={removing.error} />
      <TextField label="類別名稱" required maxLength={50} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      <Choice
        legend="圖示"
        options={categoryIconNames.map((icon) => ({
          id: icon,
          name: (
            <>
              <CategoryIcon name={icon} />
              <span className="sr-only">{icon}</span>
            </>
          ),
        }))}
        value={[draft.icon]}
        onChange={([icon]) => setDraft({ ...draft, icon })}
      />
      <p className="text-sm text-muted">刪除類別後,裡面的通路會移到「日常綜合」。</p>
    </FormDialog>
  );
}
