import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChartNoAxesColumnIncreasing } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppText } from '../ui/AppText';

export type ChartEmptyStateProps = { message?: string };

export function ChartEmptyState({
  message = 'No data available',
}: ChartEmptyStateProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={styles.empty}>
      <ChartNoAxesColumnIncreasing size={20} color={colors.textSecondary} />
      <AppText variant="caption" tone="textSecondary" align="center">
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
