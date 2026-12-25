import { addDays, todayInTaipei } from '@kiiro/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useChannels, useCurrentLedger } from '../../shared/queries.js';
import { usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { findChannelsByPlace, findVisitedChannels } from './nearby-channel.js';
import { placeNames, usePosition } from './use-position.js';

const historyDays = 56;

export function useNearbySuggestion() {
  const { gateway, source, user } = useSignedIn();
  const client = useQueryClient();
  const ledger = useCurrentLedger();
  const { data: channels } = useChannels();
  const { locationEnabled, visits } = usePreferences();
  const position = usePosition();

  const { data } = useQuery({
    queryKey: ['nearby', position, visits, ledger?.id, channels],
    enabled: Boolean(locationEnabled && position && ledger && channels),
    retry: false,
    queryFn: async () => {
      const today = todayInTaipei();
      const entries = await gateway.transactions.listLedger(ledger!.id, { from: addDays(today, -historyDays), to: today });
      const mine = entries.filter((entry) => entry.userId === user.id);
      const recorded = new Set(mine.filter((entry) => entry.date === today).map((entry) => entry.channelName));
      const candidates = channels!.filter((channel) => !recorded.has(channel.name));

      const [visited] = findVisitedChannels(position!, visits, candidates);
      const fromGoogle = !visited && source === 'server' && candidates.length > 0;
      const names = fromGoogle ? await client.fetchQuery(placeNames(position!)).catch(() => []) : [];
      const channel = visited ?? findChannelsByPlace(names, candidates)[0];
      if (!channel) return null;

      const [latest] = mine
        .filter((entry) => entry.channelName === channel.name)
        .sort((a, b) => b.date.localeCompare(a.date));
      const purchase = latest && (await gateway.transactions.get(latest.id));
      return {
        channelId: channel.id,
        channelName: channel.name,
        note: purchase?.note ?? '',
        amount: purchase?.amount,
        cardId: purchase?.cardId ?? null,
        paymentToolId: purchase?.paymentToolId,
        fromGoogle,
      };
    },
  });
  return locationEnabled ? data : null;
}
