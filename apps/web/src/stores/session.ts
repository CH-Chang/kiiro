import type { Gateway, User } from '@kiiro/core';
import { create } from 'zustand';

export type DataSource = 'server' | 'drive';

type Session =
  | { status: 'loading' | 'signed-out' }
  | { status: 'signed-in'; user: User; gateway: Gateway; source: DataSource };

export interface SessionState {
  session: Session;
  open: (user: User, gateway: Gateway, source: DataSource) => void;
  close: () => void;
  setUser: (user: User) => void;
}

export const useSession = create<SessionState>()((set) => ({
  session: { status: 'loading' },
  open: (user, gateway, source) => set({ session: { status: 'signed-in', user, gateway, source } }),
  close: () => set({ session: { status: 'signed-out' } }),
  setUser: (user) =>
    set(({ session }) => (session.status === 'signed-in' ? { session: { ...session, user } } : {})),
}));

export function useSignedIn() {
  const session = useSession((state) => state.session);
  if (session.status !== 'signed-in') throw new Error('A signed-in session is required');
  return session;
}
