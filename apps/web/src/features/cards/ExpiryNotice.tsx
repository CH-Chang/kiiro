import { expiryStatus, todayInTaipei } from '@kiiro/core';
import { Link } from '@tanstack/react-router';
import { CalendarClock } from '../../shared/ui/icons.js';
import { useOwnedCards } from '../../shared/queries.js';
import { useCardSecrets } from './use-card-secrets.js';

export function ExpiryNotice({ onOpen }: { onOpen?: () => void }) {
  const { data: cards } = useOwnedCards();
  const { data: secrets } = useCardSecrets(cards);
  const today = todayInTaipei();
  const expiring = (cards ?? [])
    .flatMap((card) => {
      const expiry = secrets?.get(card.id)?.expiry;
      return expiry ? [{ card, ...expiryStatus(expiry, today) }] : [];
    })
    .filter((item) => item.level !== 'valid')
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (!expiring.length) return null;
  return (
    <ul className="divide-y divide-line border-l-4 border-marker pl-4">
      {expiring.map(({ card, daysLeft }) => (
        <li key={card.id}>
          <Link to="/cards/$cardId" params={{ cardId: card.id }} onClick={onOpen} className="flex min-h-12 items-center gap-3 py-2 text-sm">
            <CalendarClock size={18} aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1 truncate font-medium">
              {card.bankName} {card.name}
            </span>
            <span className={daysLeft < 0 ? 'text-danger' : ''}>{daysLeft < 0 ? '已到期' : `${daysLeft} 天後到期`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
