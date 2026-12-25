import type { CardKind } from '@kiiro/core';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useCards } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { EmptyState, QueryView } from '../../shared/ui/Feedback.js';
import { Plus } from '../../shared/ui/icons.js';
import { Page } from '../../shared/ui/Page.js';
import { AddCardDialog } from './AddCardDialog.js';
import { BankLogo } from './BankLogo.js';
import { CardComparison } from './CardComparison.js';
import { CardRules } from './CardRules.js';
import { CardTabs } from './CardTabs.js';

export function RulesPage() {
  const { cardId } = useParams({ strict: false });
  const navigate = useNavigate();
  const cards = useCards();
  const [adding, setAdding] = useState<CardKind | null>(null);
  const select = (id: string) =>
    navigate({ to: '/cards/rules/$cardId', params: { cardId: id }, replace: true, resetScroll: false, viewTransition: false });

  return (
    <Page
      title="回饋規則"
      actions={
        <div className="flex gap-2">
          <Button onClick={() => setAdding('account')}>新增帳戶</Button>
          <Button variant="primary" onClick={() => setAdding('card')}>
            <Plus size={16} aria-hidden />
            新增卡片
          </Button>
        </div>
      }
    >
      <CardTabs current="/cards/rules" />
      <QueryView query={cards}>
        {(list) => {
          const card = list.find((item) => item.id === cardId) ?? list[0];
          if (!card) return <EmptyState title="加入信用卡或支付帳戶並設定回饋規則,沒有的卡也可以加進來比較。" />;
          return (
            <div className="space-y-8">
              <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-[15rem_minmax(0,1fr)]">
                <ul aria-label="卡片" className="max-h-64 overflow-y-auto border-t-2 border-ink md:max-h-none">
                  {list.map((item) => (
                    <li key={item.id} className="border-b border-line">
                      <button
                        type="button"
                        aria-current={item.id === card.id}
                        onClick={() => select(item.id)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-shadow duration-300 hover:bg-ink/5 aria-[current=true]:shadow-[inset_4px_0_0_rgb(var(--marker))]"
                      >
                        <BankLogo code={item.bankCode} className="size-5" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{item.name}</span>
                          <span className="block truncate text-xs text-muted">{item.bankName}</span>
                        </span>
                        {item.owned && <span className="shrink-0 bg-marker px-1.5 text-xs font-medium text-[#191a1c]">我有</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <CardRules key={card.id} card={card} />
              </div>
              {list.length > 1 && <CardComparison cards={list} onSelect={select} />}
            </div>
          );
        }}
      </QueryView>
      {adding && <AddCardDialog kind={adding} onClose={() => setAdding(null)} />}
    </Page>
  );
}
