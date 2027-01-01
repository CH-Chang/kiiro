import { calculateRewards, includeSubcategories, sourcesOf, todayInTaipei, type Card } from '@kiiro/core';
import { useMemo, useState } from 'react';
import { formatAmount } from '../../shared/format.js';
import { useCategories, usePaymentTools } from '../../shared/queries.js';
import { SelectField, TextField } from '../../shared/ui/Field.js';
import { Panel } from '../../shared/ui/Page.js';
import { categoryOptions } from '../channels/category-options.js';

export function CardComparison({ cards: all, onSelect }: { cards: Card[]; onSelect: (cardId: string) => void }) {
  const { data: categories = [] } = useCategories();
  const { data: tools = [] } = usePaymentTools();
  const [amount, setAmount] = useState('1000');
  const [paymentToolId, setPaymentToolId] = useState(all.some((card) => card.kind === 'card') ? 'physical-card' : 'ipass-money');

  const usable = tools.filter((tool) => sourcesOf(tool).length);
  const tool = usable.find((item) => item.id === paymentToolId);
  const cards = useMemo(() => (tool ? all.filter((card) => sourcesOf(tool).includes(card.kind)) : []), [all, tool]);

  const rows = useMemo(() => {
    const purchase = { amount: Number(amount) || 0, date: todayInTaipei(), paymentToolId, overseas: false };
    const resolved = cards.map((card) => includeSubcategories(card, categories));
    return categoryOptions(categories).map((category) => {
      const rewards = resolved.map((card) =>
        calculateRewards(card, { ...purchase, categoryId: category.id }).reduce((sum, line) => sum + line.amount, 0),
      );
      return { category, rewards, best: Math.max(...rewards) };
    });
  }, [amount, cards, categories, paymentToolId]);

  return (
    <Panel title="哪張卡在哪裡划算">
      <div className="mb-4 grid max-w-sm grid-cols-2 gap-4">
        <TextField label="一筆刷" type="number" min={1} value={amount} onChange={(event) => setAmount(event.target.value)} />
        <SelectField
          label="用什麼付"
          options={usable.map(({ id, name }) => ({ value: id, label: name }))}
          value={paymentToolId}
          onChange={setPaymentToolId}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead>
            <tr className="border-b-2 border-ink align-bottom text-sm">
              <th scope="col" className="w-24 py-2 text-left font-medium">
                類別
              </th>
              {cards.map((card) => (
                <th key={card.id} scope="col" className="min-w-24 font-medium">
                  <button type="button" onClick={() => onSelect(card.id)} className="min-h-11 w-full px-2 text-right hover:underline">
                    {card.name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ category, rewards, best }) => (
              <tr key={category.id} className="border-b border-line transition-colors hover:bg-ink/5">
                <th scope="row" className="whitespace-nowrap py-2 pr-3 text-left text-sm font-medium">
                  {category.name}
                </th>
                {rewards.map((reward, index) => (
                  <td
                    key={cards[index].id}
                    className={`px-2 font-figure text-lg font-bold transition-colors duration-500 ${best > 0 && reward === best ? 'bg-marker text-[#191a1c]' : ''}`}
                  >
                    {formatAmount(reward)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">數字是省下的元數,依今天的規則試算,不含本月已用掉的上限與累積消費。</p>
    </Panel>
  );
}
