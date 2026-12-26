import type { Card, Gateway, IsoDate } from '@kiiro/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Crop } from '../features/cards/card-crop.js';
import { usePreferences } from '../stores/preferences.js';
import { useSignedIn } from '../stores/session.js';

export interface CatalogCard {
  id: string;
  bankCode: string;
  name: string;
  imageUrl: string | null;
  face?: { ratio: number; crop?: Crop };
  discontinued: boolean;
}

export interface Catalog {
  banks: { code: string; name: string }[];
  cards: CatalogCard[];
}

export function useLedgers() {
  const { gateway } = useSignedIn();
  return useQuery({
    queryKey: ['ledgers'],
    queryFn: async () =>
      (await gateway.ledgers.list()).map((ledger) => ({
        ...ledger,
        closings: ledger.closings ?? [],
        ignoreRewards: ledger.ignoreRewards ?? false,
        ignoredRules: ledger.ignoredRules ?? [],
      })),
  });
}

export function useCurrentLedger() {
  const { data = [] } = useLedgers();
  const ledgerId = usePreferences((state) => state.ledgerId);
  return data.find((ledger) => ledger.id === ledgerId) ?? data[0];
}

export function useMembers(ledgerId: string) {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['members', ledgerId], queryFn: () => gateway.ledgers.members(ledgerId) });
}

export function useEntries(ledgerId: string | undefined, period?: { from: IsoDate; to: IsoDate }) {
  const { gateway } = useSignedIn();
  return useQuery({
    queryKey: ['entries', ledgerId, period],
    queryFn: () => gateway.transactions.listLedger(ledgerId!, period ?? {}),
    enabled: Boolean(ledgerId),
    placeholderData: (previous, query) => (query?.queryKey[1] === ledgerId ? previous : undefined),
  });
}

const listCards = async (gateway: Gateway) =>
  (await gateway.cards.list()).map((card) => ({ ...card, owned: card.owned ?? true, kind: card.kind ?? 'card' }));

export function useCards() {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['cards'], queryFn: () => listCards(gateway) });
}

const ownedOnly = (cards: Card[]) => cards.filter((card) => card.owned);

export function useOwnedCards() {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['cards'], queryFn: () => listCards(gateway), select: ownedOnly });
}

export function useChannels() {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['channels'], queryFn: () => gateway.channels.list() });
}

export function usePaymentTools() {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['payment-tools'], queryFn: () => gateway.paymentTools.list() });
}

export function useCategories() {
  const { gateway } = useSignedIn();
  return useQuery({ queryKey: ['categories'], queryFn: () => gateway.channels.listCategories() });
}

export function useCatalog(enabled = true) {
  return useQuery({
    queryKey: ['catalog'],
    enabled,
    staleTime: Infinity,
    queryFn: async (): Promise<Catalog> => {
      const response = await fetch(`${import.meta.env.BASE_URL}catalog/catalog.json`);
      if (!response.ok) throw new Error('卡片資料庫載入失敗');
      return response.json();
    },
  });
}

const unaffectedByActions = new Set<unknown>(['catalog', 'transaction', 'position', 'nearby-place']);

export function useAction<Input = void, Output = unknown>(
  action: (gateway: Gateway, input: Input) => Promise<Output>,
  onSuccess?: (output: Output, input: Input) => void,
) {
  const { gateway } = useSignedIn();
  const client = useQueryClient();
  return useMutation<Output, Error, Input>({
    mutationFn: (input) => action(gateway, input),
    onSuccess: async (output, input) => {
      await client.invalidateQueries({ predicate: ({ queryKey }) => !unaffectedByActions.has(queryKey[0]) });
      onSuccess?.(output, input);
    },
  });
}

export function useCatalogCard(catalogId: string | null | undefined) {
  const { data } = useCatalog(Boolean(catalogId));
  return data?.cards.find((card) => card.id === catalogId);
}
