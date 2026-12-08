import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ThemePreference } from '@/theme';

type ThemeState = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    set => ({
      preference: 'system',
      setPreference: preference => set({ preference }),
    }),
    {
      name: 'storescan.theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ preference }) => ({ preference }),
      merge: (stored, current) => {
        if (stored && typeof stored === 'object' && 'preference' in stored) {
          const { preference } = stored;
          if (
            preference === 'light' ||
            preference === 'dark' ||
            preference === 'system'
          ) {
            return { ...current, preference };
          }
        }
        return current;
      },
      skipHydration: true,
    },
  ),
);
