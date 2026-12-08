import React from 'react';
import { ScanLine, Store } from 'lucide-react-native';
import { MetricCard } from '@/components/analytics/MetricCard';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import {
  formatCount,
  presentGrowth,
} from '@/features/analytics/utils/analytics-format';
import type { ChannelAnalytics } from '../schemas/channel-analytics.schema';

export function ChannelDetailsMetrics({
  data,
  storeCount,
}: {
  data: ChannelAnalytics;
  storeCount: number;
}) {
  const change = presentGrowth(data.comparison);
  return (
    <TwoColumnGrid>
      <MetricCard
        label="Human scans"
        value={formatCount(data.totals.humanScans)}
        icon={ScanLine}
      />
      <MetricCard label="Raw hits" value={formatCount(data.totals.rawHits)} />
      <MetricCard
        label="vs previous period"
        growth={{
          ...change.growth,
          prominent: change.growth.direction !== 'unavailable',
        }}
        description={change.description}
      />
      <MetricCard
        label="Stores shown"
        value={formatCount(storeCount)}
        icon={Store}
      />
    </TwoColumnGrid>
  );
}
