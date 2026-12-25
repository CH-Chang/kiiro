import { addDays, todayInTaipei, type Channel } from '@kiiro/core';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { callServer } from '../../app/server-gateway.js';
import { useChannels, useCurrentLedger } from '../../shared/queries.js';
import { usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { findChannelByPlace, findVisitedChannel, type Coordinates } from './nearby-channel.js';
import { readPosition } from './position.js';

const positionLifetime = 60_000;
const placesLifetime = 15 * 60_000;
const historyDays = 56;
const round = (degrees: number) => Math.round(degrees * 1000) / 1000;

function matchPlace(client: QueryClient, position: Coordinates, candidates: Channel[]) {
  const area = { latitude: round(position.latitude), longitude: round(position.longitude) };
  return client.fetchQuery({
    queryKey: ['nearby-place', area, candidates],
    staleTime: placesLifetime,
    gcTime: placesLifetime,
    queryFn: () =>
      callServer<{ names: string[] }>('places/nearby', JSON.stringify(area)).then(
        ({ names }) => findChannelByPlace(names, candidates) ?? null,
      ),
  });
}

export function useNearbySuggestion() {
  const { gateway, source, user } = useSignedIn();
  const client = useQueryClient();
  const ledger = useCurrentLedger();
  const { data: channels } = useChannels();
  const { locationEnabled, visits } = usePreferences();
  const { data: position } = useQuery({
    queryKey: ['position'],
    queryFn: readPosition,
    enabled: locationEnabled,
    staleTime: positionLifetime,
    refetchOnWindowFocus: true,
    retry: false,
  });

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

      const visited = findVisitedChannel(position!, visits, candidates);
      const fromGoogle = !visited && source === 'server' && candidates.length > 0;
      const channel = visited ?? (fromGoogle ? await matchPlace(client, position!, candidates).catch(() => null) : null);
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
