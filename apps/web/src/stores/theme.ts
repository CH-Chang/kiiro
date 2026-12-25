import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeChoice = 'system' | 'light' | 'dark';

interface ThemeState {
  choice: ThemeChoice;
  idleMotion: boolean;
  setChoice: (choice: ThemeChoice) => void;
  setIdleMotion: (idleMotion: boolean) => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      choice: 'light',
      idleMotion: true,
      setChoice: (choice) => set({ choice }),
      setIdleMotion: (idleMotion) => set({ idleMotion }),
    }),
    { name: 'kiiro:theme' },
  ),
);

const systemDark = matchMedia('(prefers-color-scheme: dark)');

const apply = () => {
  const { choice, idleMotion } = useTheme.getState();
  const dark = choice === 'dark' || (choice === 'system' && systemDark.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.classList.toggle('still', !idleMotion);
};

apply();
useTheme.subscribe(apply);
systemDark.addEventListener('change', apply);
