import type { ChannelOption } from '@/components/analytics/channels';
import type { GrowthIndicatorProps } from '@/components/analytics/GrowthIndicator';
import type { ChartPoint } from '@/components/charts/chart.types';
import {
  formatPercent,
  presentGrowth,
} from '@/features/analytics/utils/analytics-format';
import {
  addCalendarDays,
  calendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import { channelPresentation } from '../channel-presentation';
import type { ChannelAnalytics } from '../schemas/channel-analytics.schema';
import type { WorkspaceChannel } from '../schemas/channels.schema';

export type ChannelStoreRowView = ChannelAnalytics['stores'][number] & {
  rank: number;
  growth: GrowthIndicatorProps;
};

export type ChannelAnalyticsView = {
  descriptor: ChannelOption;
  max: number;
  stores: ChannelStoreRowView[];
  calendar: { id: string; label: string }[];
  daily: ChartPoint[];
};

function storeGrowth(
  store: ChannelAnalytics['stores'][number],
): GrowthIndicatorProps {
  return presentGrowth({
    current: { humanScans: store.humanScans },
    previous: store.previous,
    humanScanChangePct: store.changePct,
  }).growth;
}

export function channelAnalyticsView(
  data: ChannelAnalytics,
  metadata: readonly WorkspaceChannel[],
  fallbackColor: string,
): ChannelAnalyticsView {
  const source = metadata.find(item => item.key === data.channel);
  const descriptor = channelPresentation(
    {
      key: data.channel,
      name: source?.name ?? data.channelName,
      accent: source?.accent ?? data.channelAccent,
      icon: source?.icon,
    },
    fallbackColor,
  );
  const max = data.stores.reduce(
    (highest, store) => Math.max(highest, store.humanScans),
    0,
  );
  const stores: ChannelStoreRowView[] = data.stores.map((store, index) => ({
    ...store,
    rank: index + 1,
    growth: storeGrowth(store),
  }));
  const counts = new Map(
    data.dailySeries.map(point => [point.date, point.humanScans]),
  );
  const calendar = Array.from(
    { length: calendarDays(data.period.from, data.period.to) },
    (_, offset) => {
      const id = addCalendarDays(data.period.from, offset);
      return { id, label: formatCalendarDate(id) };
    },
  );
  const daily: ChartPoint[] = data.dailySeries.length
    ? calendar.map(point => ({
        ...point,
        value: counts.get(point.id) ?? null,
      }))
    : [];

  return { descriptor, max, stores, calendar, daily };
}

export function channelStoreShare(data: ChannelAnalytics) {
  const best = data.bestStore;
  const total = data.totals.humanScans;
  if (!best || best.humanScans <= 0 || best.humanScans > total)
    return undefined;
  return `${best.storeName} recorded ${formatPercent(
    best.humanScans / total,
  )} of ${data.channelName} human scans in this period.`;
}
