import type { Card } from '@kiiro/core';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useCards } from '../../shared/queries.js';
import { buttonClass } from '../../shared/ui/Button.js';
import { Dialog } from '../../shared/ui/Dialog.js';
import { EmptyState, QueryView } from '../../shared/ui/Feedback.js';
import { CardFace } from './CardFace.js';
import { MyCardDialog } from './MyCardDialog.js';

export function AddMyCardDialog({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }) {
  const cards = useCards();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<Card | null>(null);

  if (picked) {
    return (
      <MyCardDialog
        card={picked}
        onClose={onClose}
        onSaved={() => {
          onAdded();
          onClose();
          navigate({ to: '/cards/$cardId', params: { cardId: picked.id }, viewTransition: false });
        }}
      />
    );
  }
  return (
    <Dialog title="加入我的卡片" wide onClose={onClose}>
      <QueryView query={cards}>
        {(list) => {
          const available = list.filter((card) => !card.owned && card.rules.length > 0);
          return (
            <div className="space-y-5">
              {available.length > 0 ? (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {available.map((card) => (
                    <li key={card.id} className="min-w-0">
                      <button type="button" onClick={() => setPicked(card)} className="w-full rounded-xl text-left hover:opacity-85">
                        <CardFace bankName={card.bankName} name={card.name} imageUrl={card.imageUrl} catalogId={card.catalogId} />
                        <span className="mt-2 line-clamp-2 text-sm font-medium">{card.name}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {card.bankName} · {card.rules.length} 條規則
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="沒有可以加入的卡片。請先設定卡片的回饋規則。" />
              )}
              <Link to="/cards/rules" className={buttonClass()}>
                前往回饋規則
              </Link>
            </div>
          );
        }}
      </QueryView>
    </Dialog>
  );
}
