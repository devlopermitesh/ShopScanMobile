import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppText } from '../ui/AppText';

export type LoadingStateProps = { label?: string };

export function LoadingState({ label = 'Loading' }: LoadingStateProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={styles.row}
    >
      <ActivityIndicator color={colors.accentText} />
      <AppText tone="textSecondary">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
});
