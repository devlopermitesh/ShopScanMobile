import React, { useEffect } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { ErrorState } from '@/components/feedback/ErrorState';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppCard } from '@/components/ui/AppCard';
import { AppButton } from '@/components/ui/AppButton';
import { useAppTheme } from '@/providers/ThemeProvider';

function RecoveryScreen({ onRetry }: { onRetry: () => void }) {
  const { theme } = useAppTheme();
  useEffect(() => {
    BootSplash.hide({ fade: false }).catch(() => {});
  }, []);

  return (
    <ScreenContainer scroll contentStyle={styles.content}>
      <StatusBar
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <AppCard>
        <ErrorState description="We couldn’t load StoreScan. Try opening it again." />
        <AppButton label="Try again" onPress={onRetry} />
      </AppCard>
    </ScreenContainer>
  );
}

export class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (
      <RecoveryScreen onRetry={() => this.setState({ failed: false })} />
    ) : (
      this.props.children
    );
  }
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
});
