import type { ChannelOption } from '@/components/analytics/channels';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type { StoreAnalyticsRow } from '@/features/analytics/schemas/store-analytics-row.schema';
import { presentGrowth } from '@/features/analytics/utils/analytics-format';
import type { StoresPage } from '../schemas/stores-analytics.schema';

export function getNextStoreCursor(
  page: StoresPage,
  pageParams: readonly (string | null)[],
) {
  const cursor = page.nextCursor;
  return cursor !== null && !pageParams.includes(cursor) ? cursor : undefined;
}

export function flattenStorePages(pages: readonly StoresPage[]) {
  const seen = new Set<string>();
  return pages.flatMap(page =>
    page.items.filter(row => {
      if (seen.has(row.storeId)) return false;
      seen.add(row.storeId);
      return true;
    }),
  );
}

export function storeGrowth(
  row: Pick<StoreAnalyticsRow, 'humanScans'> &
    Partial<Pick<StoreAnalyticsRow, 'previous' | 'changePct'>>,
) {
  return presentGrowth(
    row.previous && row.changePct !== undefined
      ? {
          current: row,
          previous: row.previous,
          humanScanChangePct: row.changePct,
        }
      : undefined,
  ).growth;
}

export function leaderboardChannels(
  rows: readonly StoreAnalyticsRow[],
  metadata: readonly ChannelOption[],
  selected: string,
  fallback: string,
) {
  const channelMap = new Map(metadata.map(channel => [channel.id, channel]));
  for (const row of rows) {
    for (const { channel, ...slice } of row.channelMix) {
      if (!channelMap.has(channel)) {
        channelMap.set(
          channel,
          channelPresentation({ ...slice, key: channel }, fallback),
        );
      }
    }
  }
  if (selected === 'all') {
    return Array.from(channelMap.values());
  }
  const channel = channelMap.get(selected);
  return channel ? [channel] : [];
}

export function storeChannelMix(
  row: StoreAnalyticsRow,
  channels: readonly ChannelOption[],
) {
  const counts = new Map(
    row.channelMix.map(slice => [slice.channel, slice.humanScans]),
  );
  return channels.flatMap(channel => {
    const value = counts.get(channel.id);
    return value === undefined ? [] : [{ ...channel, value }];
  });
}
