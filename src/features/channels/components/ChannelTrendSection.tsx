import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import { AreaChart } from '@/components/charts/AreaChart';
import type { ChartPoint } from '@/components/charts/chart.types';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';

type Props = {
  daily: readonly ChartPoint[];
  periodLabel: string;
  totalScans: number;
  color: string;
};

export const ChannelTrendSection = memo(function ChannelTrend({
  daily,
  periodLabel,
  totalScans,
  color,
}: Props) {
  return (
    <AppCard style={styles.card}>
      <SectionHeader title="Daily scans" subtitle={periodLabel} />
      {daily.length ? (
        <AreaChart
          label="Daily channel scan trend"
          showTitle={false}
          seriesLabel="Human scans"
          height={220}
          data={daily}
          color={color}
          formatValue={formatCount}
          accessibilitySummary={`Daily channel scan chart. ${periodLabel}. ${formatScans(
            totalScans,
          )} from this channel.`}
        />
      ) : (
        <AppText tone="textSecondary">
          Daily trend is unavailable for this selection.
        </AppText>
      )}
    </AppCard>
  );
});

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
