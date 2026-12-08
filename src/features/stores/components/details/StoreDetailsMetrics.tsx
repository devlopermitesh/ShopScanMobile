import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MetricCard } from '@/components/analytics/MetricCard';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { AppText } from '@/components/ui/AppText';
import {
  formatCount,
  formatPercent,
  formatScans,
  presentGrowth,
} from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';
import type { StoreDetails } from '../../schemas/store-details.schema';
import {
  channelTrendGrowth,
  type storeChartData,
} from '../../utils/store-details.mapper';

type Props = {
  data: StoreDetails;
  channels: ReturnType<typeof storeChartData>['channels'];
  trends: ReadonlyMap<string, StoreDetails['channelTrends'][number]>;
  filtered: boolean;
  onChannelPress?: (channel: string) => void;
};

export function StoreDetailsMetrics({
  data,
  channels,
  trends,
  filtered,
  onChannelPress,
}: Props) {
  const change = presentGrowth(data.comparison);
  const high = channels.reduce(
    (best, item) => Math.max(best, item.value ?? 0),
    0,
  );
  const leaders = high > 0 ? channels.filter(item => item.value === high) : [];
  const topChannel = leaders.length > 1 ? 'Shared lead' : leaders[0]?.label;

  return (
    <View style={styles.section}>
      <SectionHeader title="Store performance" />
      <TwoColumnGrid>
        <MetricCard
          label="Total scans"
          value={formatCount(data.totals.humanScans)}
        />
        <MetricCard
          label="vs previous period"
          description={change.description}
          growth={{
            ...change.growth,
            prominent: change.growth.direction !== 'unavailable',
          }}
        />
        {topChannel && (
          <MetricCard
            label="Top channel"
            value={topChannel}
            description={
              leaders.length > 1
                ? `${leaders
                    .map(item => item.label)
                    .join(', ')} · ${formatScans(high)} each`
                : formatScans(high)
            }
          />
        )}
      </TwoColumnGrid>
      <SectionHeader title="Channel performance" />
      {channels.length ? (
        <TwoColumnGrid>
          {channels.map(channel => {
            const value = channel.value;
            const total = data.totals.humanScans;
            const share =
              total && value !== null && value <= total
                ? `${formatPercent(value / total)} of ${
                    filtered ? 'selected' : 'store'
                  } scans`
                : undefined;
            return (
              <MetricCard
                key={channel.id}
                label={channel.label}
                value={value === null ? '—' : formatCount(value)}
                description={share}
                icon={channel.icon}
                iconColor={channel.color}
                growth={channelTrendGrowth(trends.get(channel.id)?.changePct)}
                accessibilityHint={
                  onChannelPress
                    ? 'Opens company-wide channel analytics'
                    : undefined
                }
                onPress={
                  onChannelPress ? () => onChannelPress(channel.id) : undefined
                }
              />
            );
          })}
        </TwoColumnGrid>
      ) : (
        <AppText tone="textSecondary">
          Channel performance is unavailable for this selection.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
