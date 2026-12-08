import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import {
  ChannelLegend,
  type ChannelLegendProps,
} from '../analytics/ChannelLegend';
import { AppText } from '../ui/AppText';
import { ChartEmptyState } from './ChartEmptyState';

export type ChartContainerProps = React.PropsWithChildren<{
  label: string;
  summary: string;
  height: number;
  legend?: ChannelLegendProps['items'];
  emptyMessage?: string;
  controls?: React.ReactNode;
  showTitle?: boolean;
}>;

export function ChartContainer({
  label,
  summary,
  height,
  legend,
  emptyMessage,
  controls,
  showTitle = true,
  children,
}: ChartContainerProps) {
  const plot = emptyMessage ? (
    <ChartEmptyState message={emptyMessage} />
  ) : (
    children
  );
  return (
    <View style={styles.container}>
      {showTitle && (
        <AppText variant="label" accessibilityRole="header">
          {label}
        </AppText>
      )}
      {emptyMessage ? (
        <View style={{ minHeight: height }}>{plot}</View>
      ) : (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={summary}
          style={{ height }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.plot}
          >
            {plot}
          </View>
        </View>
      )}
      {!!legend?.length && <ChannelLegend items={legend} />}
      {controls}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'stretch', gap: spacing.sm },
  plot: { flex: 1 },
});
