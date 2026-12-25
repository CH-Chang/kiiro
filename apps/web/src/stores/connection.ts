import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ConnectionMode = 'server' | 'drive';

interface ConnectionState {
  mode: ConnectionMode | null;
  serverUrl: string;
  driveOpened: boolean;
  setDriveOpened: (driveOpened: boolean) => void;
  useServer: (serverUrl: string) => void;
  useDrive: () => void;
  disconnect: () => void;
}

export const useConnection = create<ConnectionState>()(
  persist(
    (set) => ({
      mode: null,
      serverUrl: import.meta.env.VITE_API_URL ?? '',
      driveOpened: false,
      setDriveOpened: (driveOpened) => set({ driveOpened }),
      useServer: (serverUrl) => set({ mode: 'server', serverUrl }),
      useDrive: () => set({ mode: 'drive' }),
      disconnect: () => set({ mode: null }),
    }),
    { name: 'kiiro:connection' },
  ),
);
