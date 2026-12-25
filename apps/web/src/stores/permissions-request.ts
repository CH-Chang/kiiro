import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const usePermissionsRequest = create<{ finished: boolean; finish: () => void }>()(
  persist((set) => ({ finished: false, finish: () => set({ finished: true }) }), { name: 'kiiro:permissions' }),
);
