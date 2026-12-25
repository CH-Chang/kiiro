import { todayInTaipei } from '@kiiro/core';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useOwnedCards } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { EmptyState, QueryView } from '../../shared/ui/Feedback.js';
import { Plus } from '../../shared/ui/icons.js';
import { Page } from '../../shared/ui/Page.js';
import { AddMyCardDialog } from './AddMyCardDialog.js';
import { allCards, viewCards } from './card-view.js';
import { CardComparison } from './CardComparison.js';
import { CardFilter } from './CardFilter.js';
import { CardTabs } from './CardTabs.js';
import { CardWheel } from './CardWheel.js';
import { ExpiryNotice } from './ExpiryNotice.js';
import { MyCard } from './MyCard.js';
import { MyCardDialog } from './MyCardDialog.js';
import { useCardSecrets } from './use-card-secrets.js';

export function CardsPage() {
  const { cardId } = useParams({ strict: false });
  const navigate = useNavigate();
  const cards = useOwnedCards();
  const { data: secrets } = useCardSecrets(cards.data);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [view, setView] = useState(allCards);
  const showAll = () => setView(allCards);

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
      <CardTabs current="/cards" />
      <ExpiryNotice onOpen={showAll} />
      <QueryView query={cards}>
        {(list) => {
          if (!list.length) return <EmptyState title="先設定卡片的回饋規則,再加入我的卡片,記帳時就會自動計算回饋。" />;
          const shown = viewCards(list, secrets, view, todayInTaipei());
          const card = shown.find((item) => item.id === cardId) ?? shown[0];
          return (
            <div className="space-y-8">
              {list.length > 1 && <CardFilter cards={list} view={view} onChange={setView} />}
              {card ? (
                <>
                  <CardWheel
                    key={shown.map((item) => item.id).join()}
                    cards={shown}
                    selectedId={card.id}
                    lastFour={(id) => secrets?.get(id)?.lastFour}
                    onSelect={select}
                    onOpen={() => setEditing(true)}
                  />
                  <MyCard key={card.id} card={card} secret={secrets?.get(card.id)} onEdit={() => setEditing(true)} />
                  {editing && <MyCardDialog card={card} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
                  {shown.length > 1 && <CardComparison cards={shown} onSelect={select} />}
                </>
              ) : (
                <EmptyState title="沒有符合條件的卡片。">
                  <Button onClick={showAll}>顯示全部</Button>
                </EmptyState>
              )}
            </div>
          );
        }}
      </QueryView>
      {adding && <AddMyCardDialog onAdded={showAll} onClose={() => setAdding(false)} />}
    </Page>
  );
}
