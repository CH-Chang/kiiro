import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppLockState {
  enabled: boolean;
  allowScreenshots: boolean;
  setEnabled: (enabled: boolean) => void;
  setAllowScreenshots: (allowScreenshots: boolean) => void;
}

export const useAppLock = create<AppLockState>()(
  persist(
    (set) => ({
      enabled: false,
      allowScreenshots: true,
      setEnabled: (enabled) => set({ enabled }),
      setAllowScreenshots: (allowScreenshots) => set({ allowScreenshots }),
    }),
    {
      name: 'kiiro:app-lock',
      version: 1,
      migrate: (stored) => {
        const { enabled } = stored as Pick<AppLockState, 'enabled'>;
        return { enabled, allowScreenshots: !enabled } as AppLockState;
      },
    },
  ),
);
