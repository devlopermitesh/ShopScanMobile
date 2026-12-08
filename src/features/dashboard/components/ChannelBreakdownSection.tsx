import React from 'react';
import { StyleSheet } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { DonutChart } from '@/components/charts/DonutChart';
import type { ChartSlice } from '@/components/charts/chart.types';
import { spacing } from '@/theme';
import { formatCount, formatPercent } from '../utils/overview-presentation';

function formatBreakdown(value: number, total: number) {
  return total
    ? `${formatCount(value)} (${formatPercent(value / total)})`
    : formatCount(value);
}

export function ChannelBreakdownSection({
  slices,
  selectedChannel,
  onSlicePress,
}: {
  slices: readonly ChartSlice[];
  selectedChannel: string;
  onSlicePress?: (id: string) => void;
}) {
  const total = slices.reduce((sum, slice) => sum + (slice.value ?? 0), 0);
  const active = slices.find(slice => slice.id === selectedChannel);

  return (
    <AppCard style={styles.card}>
      <DonutChart
        label={active ? `${active.label} scan breakdown` : 'Channel breakdown'}
        data={slices}
        centerLabel={formatCount(total)}
        formatSliceValue={formatBreakdown}
        onSlicePress={onSlicePress}
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
