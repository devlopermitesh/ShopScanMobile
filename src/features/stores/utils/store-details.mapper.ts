import type { ChannelOption } from '@/components/analytics/channels';
import type { GrowthIndicatorProps } from '@/components/analytics/GrowthIndicator';
import type { ChartPoint, ChartSeries } from '@/components/charts/chart.types';
import { channelSlices } from '@/features/analytics/utils/channel-slices';
import {
  addCalendarDays,
  calendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import { formatPercent } from '@/features/analytics/utils/analytics-format';
import type { StoreDetails } from '../schemas/store-details.schema';

const deviceNames = new Map([
  ['MOBILE', 'Mobile'],
  ['DESKTOP', 'Desktop'],
  ['TABLET', 'Tablet'],
  ['OTHER', 'Other'],
]);

function countByDay(scans: StoreDetails['dailySeries']) {
  return Object.fromEntries(scans.map(point => [point.date, point.humanScans]));
}

export function storeChartData(
  data: StoreDetails,
  metadata: readonly ChannelOption[],
  fallbackColor: string,
) {
  const channels = channelSlices(data.channels, metadata, fallbackColor);
  const descriptors = new Map(channels.map(channel => [channel.id, channel]));
  const trends = new Map(
    data.channelTrends.map(trend => [trend.channel, trend]),
  );
  const calendar = Array.from(
    { length: calendarDays(data.period.from, data.period.to) },
    (_, offset) => {
      const id = addCalendarDays(data.period.from, offset);
      return { id, label: formatCalendarDate(id) };
    },
  );
  const multiSeries: ChartSeries[] = data.channelTrends.flatMap(trend => {
    const descriptor = descriptors.get(trend.channel);
    return descriptor && trend.scans.length
      ? [{ ...descriptor, values: countByDay(trend.scans) }]
      : [];
  });
  const dailyCounts = countByDay(data.dailySeries);
  const daily: ChartPoint[] = data.dailySeries.length
    ? calendar.map(point => ({
        ...point,
        value: dailyCounts[point.id] ?? null,
      }))
    : [];

  return { channels, trends, calendar, multiSeries, daily };
}

export function channelTrendGrowth(
  changePct: number | undefined,
): GrowthIndicatorProps | undefined {
  if (changePct === undefined || changePct === 100) {
    return undefined;
  }
  const direction =
    changePct > 0 ? 'positive' : changePct < 0 ? 'negative' : 'neutral';
  return {
    direction,
    label: `${changePct > 0 ? '+' : ''}${formatPercent(changePct / 100)}`,
  };
}

export function hourlyPoints(buckets: StoreDetails['byHour']): ChartPoint[] {
  if (!buckets.length) {
    return [];
  }
  const counts = new Map(
    buckets.map(bucket => [bucket.hour, bucket.humanScans]),
  );
  return Array.from({ length: 24 }, (_, hour) => ({
    id: String(hour),
    label: `${String(hour).padStart(2, '0')}:00`,
    value: counts.get(hour) ?? null,
  }));
}

export function deviceBreakdown(buckets: StoreDetails['deviceSplit']) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.humanScans, 0);
  const items = buckets.map(({ deviceType, humanScans }) => {
    const fallback = deviceType.toLowerCase().replace(/[_-]+/g, ' ');
    return {
      id: deviceType,
      label:
        deviceNames.get(deviceType) ??
        `${fallback.charAt(0).toUpperCase()}${fallback.slice(1)}`,
      value: humanScans,
    };
  });
  return { total, items };
}
