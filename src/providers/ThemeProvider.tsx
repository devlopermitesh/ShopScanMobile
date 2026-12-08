import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useThemeStore } from '@/store/theme.store';
import {
  darkTheme,
  lightTheme,
  type AppTheme,
  type ThemePreference,
} from '@/theme';

type ThemeContextValue = {
  theme: AppTheme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  ready: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
let hydration: Promise<void> | undefined;

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const scheme = useColorScheme();
  const preference = useThemeStore(state => state.preference);
  const setPreference = useThemeStore(state => state.setPreference);
  const [ready, setReady] = useState(() => useThemeStore.persist.hasHydrated());

  useEffect(() => {
    let active = true;
    hydration ??= Promise.resolve(useThemeStore.persist.rehydrate()).catch(
      () => {},
    );
    hydration.then(() => {
      if (active) {
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const mode = preference === 'system' ? scheme : preference;
  const theme = mode === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, ready }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme requires ThemeProvider');
  }
  return context;
}
