import { todayInTaipei } from '@kiiro/core';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { formatAmount } from '../../shared/format.js';
import { Button, IconButton } from '../../shared/ui/Button.js';
import { X } from '../../shared/ui/icons.js';
import { balanceSource, usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { useNearbySuggestion } from '../nearby/use-nearby-suggestion.js';

const refreshInterval = 15 * 60 * 1000;

const keyOf = ({ channelId, note }: { channelId: string | null; note: string }) => `${todayInTaipei()}:${channelId ?? note}`;

export function SuggestionPrompt() {
  const { gateway } = useSignedIn();
  const navigate = useNavigate();
  const { dismissedSuggestions, dismissSuggestion } = usePreferences();
  const nearby = useNearbySuggestion();
  const { data: habits = [] } = useQuery({
    queryKey: ['suggestions'],
    queryFn: () => gateway.transactions.suggest(),
    staleTime: refreshInterval,
    refetchInterval: refreshInterval,
    refetchOnWindowFocus: true,
  });
  const suggestions = [
    ...(nearby ? [{ ...nearby, reason: '你在附近,要記一筆嗎?' }] : []),
    ...habits.map((habit) => ({ ...habit, reason: `這個時間你常記,最近有 ${habit.days} 天`, fromGoogle: false })),
  ];
  const suggestion = suggestions.find((item) => !dismissedSuggestions.includes(keyOf(item)));
  if (!suggestion) return null;

  const { channelId, channelName, note, amount, cardId, paymentToolId, reason, fromGoogle } = suggestion;
  const record = () => {
    dismissSuggestion(keyOf(suggestion));
    navigate({
      to: '/record',
      search: { amount, paymentToolId, note: note || undefined, channelId: channelId ?? undefined, cardId: cardId ?? (paymentToolId && balanceSource) },
    });
  };

  return (
    <aside
      key={keyOf(suggestion)}
      aria-label="記帳建議"
      className="slip-in fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border border-line bg-surface p-4 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.45)] lg:inset-x-auto lg:bottom-auto lg:right-8 lg:top-18 lg:w-72"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-muted">{reason}</p>
          <p className="mt-1 truncate font-bold">
            {channelId ? channelName : note}
            {amount !== undefined && <span className="ml-1 font-figure">${formatAmount(amount)}</span>}
          </p>
        </div>
        <IconButton label="今天不用" onClick={() => dismissSuggestion(keyOf(suggestion))}>
          <X size={16} />
        </IconButton>
      </div>
      <Button variant="primary" onClick={record} className="mt-3 w-full">
        記這筆
      </Button>
      {fromGoogle && (
        <p translate="no" className="mt-2 whitespace-nowrap font-[Roboto,sans-serif] text-xs text-[#5e5e5e] dark:text-white">
          Google Maps
        </p>
      )}
    </aside>
  );
}
