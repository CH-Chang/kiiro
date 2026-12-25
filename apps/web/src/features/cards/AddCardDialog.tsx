import type { Card, CardInput } from '@kiiro/core';
import { useNavigate } from '@tanstack/react-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { useCards, useCatalog, type Catalog, type CatalogCard } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { QueryView } from '../../shared/ui/Feedback.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { BankLogo } from './BankLogo.js';
import { toInput } from './card-input.js';
import { CardFace } from './CardFace.js';
import { CardFormDialog } from './CardFormDialog.js';
import { useCardSecrets } from './use-card-secrets.js';

const pageSize = 24;

const blankCard: Omit<CardInput, 'owned'> = {
  catalogId: null,
  bankCode: '',
  bankName: '',
  name: '',
  imageUrl: null,
  note: '',
  statementDay: 10,
  rounding: 'round',
  planPolicy: 'daily',
  planSwitches: [],
  overseasFeeRate: 1.5,
  rules: [],
  caps: [],
};

interface AddCardDialogProps {
  owned: boolean;
  to: '/cards/$cardId' | '/cards/rules/$cardId';
  onClose: () => void;
}

export function AddCardDialog({ owned, to, onClose }: AddCardDialogProps) {
  const { data: cards } = useCards();
  const secrets = useCardSecrets(cards);
  const catalog = useCatalog();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<{ input: CardInput; card?: Card } | null>(null);

  if (draft) {
    return (
      <CardFormDialog
        initial={draft.input}
        card={draft.card}
        secrets={draft.card && secrets.data?.get(draft.card.id)}
        onClose={onClose}
        onSaved={(card) => {
          onClose();
          navigate({ to: card.owned ? to : '/cards/rules/$cardId', params: { cardId: card.id }, viewTransition: false });
        }}
      />
    );
  }
  return (
    <Dialog title="新增卡片" wide onClose={onClose}>
      <QueryView query={secrets}>
        {() => (
          <QueryView query={catalog}>
            {(data) => (
              <CatalogPicker
                catalog={data}
                onCustom={() => setDraft({ input: { ...blankCard, owned } })}
                onPick={({ id: catalogId, bankCode, name, imageUrl }, bankName) => {
                  const card = cards?.find((item) => !item.owned && item.catalogId === catalogId);
                  setDraft(
                    card
                      ? { input: { ...toInput(card), owned }, card }
                      : { input: { ...blankCard, owned, catalogId, bankCode, bankName, name, imageUrl } },
                  );
                }}
              />
            )}
          </QueryView>
        )}
      </QueryView>
    </Dialog>
  );
}

interface CatalogPickerProps {
  catalog: Catalog;
  onPick: (card: CatalogCard, bankName: string) => void;
  onCustom: () => void;
}

function CatalogPicker({ catalog, onPick, onCustom }: CatalogPickerProps) {
  const [search, setSearch] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const keyword = useDeferredValue(search.trim().toLowerCase());
  const banks = useMemo(() => new Map(catalog.banks.map((bank) => [bank.code, bank.name])), [catalog]);
  const matches = useMemo(
    () =>
      catalog.cards.filter(
        (card) =>
          !card.discontinued &&
          (!bankCode || card.bankCode === bankCode) &&
          (!keyword || `${banks.get(card.bankCode)} ${card.name}`.toLowerCase().includes(keyword)),
      ),
    [catalog, banks, bankCode, keyword],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="搜尋卡片或銀行"
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setLimit(pageSize);
          }}
        />
        <SelectField
          label="銀行"
          value={bankCode}
          options={[
            { value: '', label: '全部銀行' },
            ...catalog.banks.map(({ code, name }) => ({ value: code, label: name, icon: <BankLogo code={code} /> })),
          ]}
          onChange={(code) => {
            setBankCode(code);
            setLimit(pageSize);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {matches.length} 張卡片
        </p>
        <Button onClick={onCustom}>找不到?自行輸入</Button>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {matches.slice(0, limit).map((card) => {
          const bankName = banks.get(card.bankCode) ?? '';
          return (
            <li key={card.id} className="min-w-0">
              <button type="button" onClick={() => onPick(card, bankName)} className="w-full rounded-xl text-left hover:opacity-85">
                <CardFace bankName={bankName} name={card.name} imageUrl={card.imageUrl} />
                <span className="mt-2 line-clamp-2 text-sm font-medium">{card.name}</span>
                <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  <BankLogo code={card.bankCode} className="size-4" />
                  <span className="truncate">{bankName}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {matches.length > limit && (
        <Button className="w-full" onClick={() => setLimit(limit + pageSize)}>
          顯示更多
        </Button>
      )}
    </div>
  );
}
