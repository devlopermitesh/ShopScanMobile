import React from 'react';
import { ScanLine, Store } from 'lucide-react-native';
import { MetricCard } from '@/components/analytics/MetricCard';
import type { ChannelOption } from '@/components/analytics/channels';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import type { Overview } from '../schemas/overview.schema';
import {
  formatCount,
  formatPercent,
  formatScans,
  presentGrowth,
} from '../utils/overview-presentation';

export function OverviewMetrics({
  data,
  channels,
  onChannelPress,
}: {
  data: Overview;
  channels: readonly ChannelOption[];
  onChannelPress?: () => void;
}) {
  const { totals, topStore, topChannel, topChannelLabel } = data;
  const leadingChannel = channels.find(
    channel => channel.id === topChannel?.channel,
  );
  const { growth, description } = presentGrowth(data.comparison);
  const channelShare =
    topChannel && totals.humanScans
      ? formatPercent(topChannel.humanScans / totals.humanScans)
      : undefined;

  return (
    <TwoColumnGrid>
      <MetricCard
        label="Total scans"
        value={formatCount(totals.humanScans)}
        icon={ScanLine}
      />
      <MetricCard
        label="Top store"
        value={topStore?.storeName ?? '—'}
        icon={Store}
        description={
          topStore ? formatScans(topStore.humanScans) : 'No store scans'
        }
      />
      <MetricCard
        label="Top channel"
        icon={leadingChannel?.icon}
        value={
          leadingChannel?.label ?? topChannelLabel ?? topChannel?.channel ?? '—'
        }
        description={
          topChannel
            ? [formatScans(topChannel.humanScans), channelShare]
                .filter(Boolean)
                .join(' · ')
            : 'No channel scans'
        }
        onPress={topChannel ? onChannelPress : undefined}
      />
      <MetricCard
        label="vs previous period"
        growth={{ ...growth, prominent: growth.direction !== 'unavailable' }}
        description={description}
      />
    </TwoColumnGrid>
  );
}
