import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pie, PolarChart } from 'victory-native';
import { AppText } from '../ui/AppText';
import { ChartContainer } from './ChartContainer';
import { ChartControls } from './ChartControls';
import { chartValueLabel, distributionData } from './chart-data';
import type { DistributionChartProps } from './chart.types';

export function DonutChart({
  data,
  label,
  height = 180,
  accessibilitySummary,
  onSlicePress,
  formatValue,
  centerLabel,
  formatSliceValue,
}: DistributionChartProps) {
  const { entries, parts, hasValues } = useMemo(
    () => distributionData(data),
    [data],
  );
  const total = entries.reduce((sum, item) => sum + (item.value ?? 0), 0);
  const legend = entries.map(item => ({
    ...item,
    valueLabel:
      item.value !== null && formatSliceValue
        ? formatSliceValue(item.value, total)
        : chartValueLabel(item.value, formatValue),
  }));
  const summary =
    accessibilitySummary ??
    [
      label,
      centerLabel && `Total: ${centerLabel}`,
      ...legend.map(item => `${item.label}: ${item.valueLabel}`),
    ]
      .filter(Boolean)
      .join('. ');
  return (
    <ChartContainer
      label={label}
      height={height}
      legend={legend}
      summary={summary}
      emptyMessage={
        parts.length
          ? undefined
          : hasValues
          ? 'Total is zero'
          : 'No data available'
      }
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
      {parts.length > 0 && (
        <View style={styles.chart}>
          <PolarChart
            data={parts}
            labelKey="label"
            valueKey="fraction"
            colorKey="color"
            containerStyle={styles.chart}
          >
            <Pie.Chart innerRadius="70%" />
          </PolarChart>
          {centerLabel && (
            <View pointerEvents="none" style={styles.center}>
              <AppText
                variant="sectionTitle"
                align="center"
                style={styles.centerLabel}
              >
                {centerLabel}
              </AppText>
            </View>
          )}
        </View>
      )}
    </ChartContainer>
  );
}

const styles = StyleSheet.create({
  chart: { flex: 1 },
  center: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerLabel: { maxWidth: '50%' },
});
