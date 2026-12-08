import type { ChartSlice } from '@/components/charts/chart.types';
import type { ChannelOption } from '@/components/analytics/channels';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type { AnalyticsChannelSlice } from '../schemas/store-analytics-row.schema';

export function channelSlices(
  items: readonly AnalyticsChannelSlice[],
  metadata: readonly ChannelOption[],
  fallbackColor: string,
): (ChannelOption & ChartSlice)[] {
  const channels = new Map(metadata.map(channel => [channel.id, channel]));
  return items.map(({ channel, name, accent, icon, humanScans }) => ({
    ...(channels.get(channel) ??
      channelPresentation({ key: channel, name, accent, icon }, fallbackColor)),
    value: humanScans,
  }));
}
