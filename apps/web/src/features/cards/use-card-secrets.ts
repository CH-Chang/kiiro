import type { Card } from '@kiiro/core';
import { useQuery } from '@tanstack/react-query';
import { isNative } from '../../platform/native-plugins.js';
import { nativeSecretStore } from '../../platform/native-secret-store.js';
import { webSecretStore, type CardSecrets } from './card-secrets.js';

export const secretStore = isNative ? nativeSecretStore : webSecretStore;

export const useCardSecrets = (cards: Card[] | undefined) =>
  useQuery({
    queryKey: ['card-secrets', cards?.map((card) => card.id)],
    enabled: Boolean(cards),
    queryFn: async () => {
      const entries = await Promise.all(
        cards!.map(async ({ id }) => [id, await secretStore.read(id)] as const),
      );
      return new Map(entries.filter((entry): entry is [string, CardSecrets] => entry[1] !== null));
    },
  });
