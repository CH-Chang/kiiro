import { create } from 'zustand';
import type { Visit } from '../features/nearby/nearby-channel.js';
import { persist } from 'zustand/middleware';

interface PreferencesState {
  ledgerId: string | null;
  paymentToolId: string;
  cardId: string | null;
  dismissedSuggestions: string[];
  registrationsCollapsed: boolean;
  toggleRegistrations: () => void;
  activeRulesOnly: boolean;
  setActiveRulesOnly: (activeRulesOnly: boolean) => void;
  locationEnabled: boolean;
  visits: Visit[];
  setLocationEnabled: (locationEnabled: boolean) => void;
  addVisit: (visit: Visit) => void;
  clearVisits: () => void;
  dismissSuggestion: (key: string) => void;
  selectLedger: (ledgerId: string) => void;
  rememberPayment: (paymentToolId: string, cardId: string | null) => void;
  reset: () => void;
}

const initial = {
  ledgerId: null,
  paymentToolId: 'line-pay',
  cardId: null,
  dismissedSuggestions: [],
  registrationsCollapsed: false,
  activeRulesOnly: false,
  locationEnabled: false,
  visits: [],
};
export const balanceSource = 'balance';
const rememberedDismissals = 10;
const rememberedVisits = 200;

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...initial,
      toggleRegistrations: () => set((state) => ({ registrationsCollapsed: !state.registrationsCollapsed })),
      setActiveRulesOnly: (activeRulesOnly) => set({ activeRulesOnly }),
      dismissSuggestion: (key) =>
        set(({ dismissedSuggestions }) => ({
          dismissedSuggestions: [key, ...dismissedSuggestions].slice(0, rememberedDismissals),
        })),
      setLocationEnabled: (locationEnabled) => set(locationEnabled ? { locationEnabled } : { locationEnabled, visits: [] }),
      addVisit: (visit) =>
        set(({ locationEnabled, visits }) => (locationEnabled ? { visits: [visit, ...visits].slice(0, rememberedVisits) } : {})),
      clearVisits: () => set({ visits: [] }),
      selectLedger: (ledgerId) => set({ ledgerId }),
      rememberPayment: (paymentToolId, cardId) => set((state) => ({ paymentToolId, cardId: cardId ?? state.cardId })),
      reset: () => set(initial),
    }),
    { name: 'kiiro:preferences' },
  ),
);
