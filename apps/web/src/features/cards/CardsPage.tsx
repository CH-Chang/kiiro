import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useCards } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { EmptyState, QueryView } from '../../shared/ui/Feedback.js';
import { Plus } from '../../shared/ui/icons.js';
import { Page } from '../../shared/ui/Page.js';
import { AddCardDialog } from './AddCardDialog.js';
import { CardComparison } from './CardComparison.js';
import { CardDetail } from './CardDetail.js';
import { CardWheel } from './CardWheel.js';
import { ExpiryNotice } from './ExpiryNotice.js';
import { useCardSecrets } from './use-card-secrets.js';

export function CardsPage() {
  const { cardId } = useParams({ strict: false });
  const navigate = useNavigate();
  const cards = useCards();
  const { data: secrets } = useCardSecrets(cards.data);
  const [adding, setAdding] = useState(false);

  const select = (id: string) =>
    navigate({ to: '/cards/$cardId', params: { cardId: id }, replace: true, resetScroll: false, viewTransition: false });

  return (
    <Page
      title="我的卡片"
      actions={
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />
          新增卡片
        </Button>
      }
    >
      <ExpiryNotice />
      <QueryView query={cards}>
        {(list) => {
          const card = list.find((item) => item.id === cardId) ?? list[0];
          if (!card) return <EmptyState title="加入常用的信用卡,記帳時就會自動計算回饋。" />;
          return (
            <div className="space-y-8">
              <CardWheel
                cards={list}
                selectedId={card.id}
                lastFour={(id) => secrets?.get(id)?.lastFour}
                onSelect={select}
              />
              <CardDetail key={card.id} card={card} secret={secrets?.get(card.id)} />
              {list.length > 1 && <CardComparison cards={list} onSelect={select} />}
            </div>
          );
        }}
      </QueryView>
      {adding && <AddCardDialog onClose={() => setAdding(false)} />}
    </Page>
  );
}
