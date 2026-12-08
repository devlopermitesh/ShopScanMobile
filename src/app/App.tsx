import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { RootNavigator } from '@/navigation';
import { SplashScreen } from '@/features/startup';
import { useAppTheme } from '@/providers/ThemeProvider';
import { AppProviders } from './AppProviders';
import { AppErrorBoundary } from './AppErrorBoundary';

type AppStage = 'splash' | 'access';

export function App() {
  return (
    <AppProviders>
      <AppErrorBoundary>
        <AppContent />
      </AppErrorBoundary>
    </AppProviders>
  );
}

function AppContent() {
  const { theme, ready } = useAppTheme();
  const [stage, setStage] = useState<AppStage>('splash');
  const colors = theme.colors;
  const dark = theme.mode === 'dark';

  const handleSplashComplete = useCallback(() => {
    setStage('access');
  }, []);

  const navigationTheme = {
    ...(dark ? DarkTheme : DefaultTheme),
    colors: {
      primary: colors.accentText,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.danger,
    },
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={stage === 'splash' || dark ? 'light-content' : 'dark-content'}
      />
      {ready && (
        <NavigationContainer theme={navigationTheme}>
          <RootNavigator />
        </NavigationContainer>
      )}
      {stage === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
