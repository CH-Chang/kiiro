import type { Card } from '@kiiro/core';
import { SelectField } from '../../shared/ui/Field.js';
import { BankLogo } from './BankLogo.js';
import type { CardView } from './card-view.js';

interface CardFilterProps {
  cards: Card[];
  view: CardView;
  onChange: (view: CardView) => void;
}

export function CardFilter({ cards, view, onChange }: CardFilterProps) {
  const banks = new Map(cards.map((card) => [card.bankName, card.bankCode]));
  return (
    <div className="grid grid-cols-2 gap-4 sm:max-w-2xl sm:grid-cols-3">
      <SelectField
        label="銀行"
        value={view.bank}
        options={[
          { value: '', label: '全部銀行' },
          ...[...banks].map(([name, code]) => ({ value: name, label: name, icon: <BankLogo code={code} /> })),
        ]}
        onChange={(bank) => onChange({ ...view, bank })}
      />
      <SelectField
        label="到期日"
        value={view.expiry}
        options={[
          { value: '', label: '不限' },
          { value: '90', label: '三個月內到期' },
          { value: '365', label: '一年內到期' },
          { value: 'expired', label: '已到期' },
          { value: 'unknown', label: '未填到期日' },
        ]}
        onChange={(expiry) => onChange({ ...view, expiry })}
      />
      <SelectField
        label="排序"
        value={view.order}
        options={[
          { value: 'bank', label: '依銀行' },
          { value: 'expiry', label: '最快到期' },
          { value: 'statement', label: '依結帳日' },
        ]}
        onChange={(order) => onChange({ ...view, order })}
      />
    </div>
  );
}
