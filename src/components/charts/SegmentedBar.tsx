import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius } from '@/theme';
import { ChartContainer } from './ChartContainer';
import { ChartControls } from './ChartControls';
import { chartValueLabel, distributionData } from './chart-data';
import type { DistributionChartProps } from './chart.types';

export function SegmentedBar({
  data,
  label,
  height = 12,
  accessibilitySummary,
  onSlicePress,
  formatValue,
  compact = false,
}: DistributionChartProps & { compact?: boolean }) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { entries, parts, hasValues } = useMemo(
    () => distributionData(data),
    [data],
  );
  const legend = entries.map(item => ({
    ...item,
    valueLabel: chartValueLabel(item.value, formatValue),
  }));
  const summary =
    accessibilitySummary ??
    [
      label,
      parts.length
        ? 'Contribution by category'
        : hasValues
        ? 'Total is zero'
        : '',
      ...legend.map(item => `${item.label}: ${item.valueLabel}`),
    ]
      .filter(Boolean)
      .join('. ');
  return (
    <ChartContainer
      label={label}
      height={height}
      showTitle={!compact}
      legend={compact ? undefined : legend}
      summary={summary}
      emptyMessage={!hasValues ? 'No data available' : undefined}
      controls={
        onSlicePress && legend.length ? (
          <ChartControls
            items={legend.map(item => ({
              id: item.id,
              label: `${item.label}: ${item.valueLabel}`,
            }))}
            onPress={onSlicePress}
          />
        ) : undefined
      }
    >
      <View
        style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}
      >
        {parts.map(item => (
          <View
            key={item.id}
            style={{ flex: item.fraction, backgroundColor: item.color }}
          />
        ))}
      </View>
    </ChartContainer>
  );
}

const styles = StyleSheet.create({
  track: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
