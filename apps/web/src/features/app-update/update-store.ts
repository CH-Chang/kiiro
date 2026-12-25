import { create } from 'zustand';
import type { AppUpdateInfo } from './app-update.js';

interface AppUpdateState {
  current: string | null;
  update: AppUpdateInfo | null;
  open: boolean;
  show: (current: string, update: AppUpdateInfo) => void;
  close: () => void;
}

export const useAppUpdate = create<AppUpdateState>((set) => ({
  current: null,
  update: null,
  open: false,
  show: (current, update) => set({ current, update, open: true }),
  close: () => set({ open: false }),
}));
