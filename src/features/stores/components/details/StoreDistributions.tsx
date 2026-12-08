import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import type { ChartSlice } from '@/components/charts/chart.types';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  formatCount,
  formatPercent,
} from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';
import type { StoreDetails } from '../../schemas/store-details.schema';
import {
  deviceBreakdown,
  hourlyPoints,
} from '../../utils/store-details.mapper';

function formatSlice(value: number, total: number) {
  return total > 0
    ? `${formatCount(value)} · ${formatPercent(value / total)}`
    : formatCount(value);
}

function Distributions({
  channels,
  byHour,
  deviceSplit,
  timezone,
}: {
  channels: readonly ChartSlice[];
  byHour: StoreDetails['byHour'];
  deviceSplit: StoreDetails['deviceSplit'];
  timezone: string;
}) {
  const hours = useMemo(() => hourlyPoints(byHour), [byHour]);
  const devices = useMemo(() => deviceBreakdown(deviceSplit), [deviceSplit]);

  return (
    <>
      <AppCard>
        <DonutChart
          label="Channel breakdown"
          data={channels}
          formatSliceValue={formatSlice}
          centerLabel={formatCount(
            channels.reduce((sum, channel) => sum + (channel.value ?? 0), 0),
          )}
        />
      </AppCard>
      <AppCard style={styles.section}>
        <SectionHeader
          title="Scans by time of day"
          subtitle={`Hourly scan activity · ${timezone}`}
        />
        {hours.length ? (
          <BarChart
            label="Hourly human scans"
            showTitle={false}
            showLegend={false}
            data={hours}
            formatValue={formatCount}
            accessibilitySummary={`Human scans by hour in ${timezone}. ${hours
              .flatMap(point =>
                point.value === null
                  ? []
                  : [`${point.label}: ${formatCount(point.value)}`],
              )
              .join('. ')}`}
          />
        ) : (
          <AppText tone="textSecondary">
            Hourly scan data is unavailable for this selection.
          </AppText>
        )}
      </AppCard>
      <AppCard style={styles.section}>
        <SectionHeader
          title="Device breakdown"
          subtitle="Human scans by device type"
        />
        {devices.items.map(device => (
          <View key={device.id} style={styles.section}>
            <View style={styles.summary}>
              <AppText variant="label" style={styles.deviceLabel}>
                {device.label}
              </AppText>
              <AppText tone="textSecondary" variant="bodySmall">
                {formatSlice(device.value, devices.total)}
              </AppText>
            </View>
            <ProgressBar
              label={device.label}
              value={device.value}
              max={devices.total || 1}
            />
          </View>
        ))}
        {!devices.items.length && (
          <AppText tone="textSecondary">
            Device analytics are unavailable for this selection.
          </AppText>
        )}
      </AppCard>
    </>
  );
}

export const StoreDistributions = memo(Distributions);

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  summary: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  deviceLabel: { flex: 1 },
});
