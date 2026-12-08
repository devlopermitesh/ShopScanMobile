import type { ChannelOption } from '@/components/analytics/channels';
import { channelPresentation } from '@/features/channels/channel-presentation';
import {
  formatPercent,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import type { AppTheme } from '@/theme';
import type {
  CompareResponse,
  CompareStoreRow,
  CompareStoresPage,
} from '../schemas/compare.schema';

export type ComparisonColors = { left: string; right: string };

export function comparisonColors(theme: AppTheme): ComparisonColors {
  return {
    left: theme.colors.primary,
    right: theme.mode === 'dark' ? '#94A3B8' : '#64748B',
  };
}

export type CompareChannelView = ChannelOption & {
  left: CompareResponse['breakdown'][number]['left'];
  right: CompareResponse['breakdown'][number]['right'];
};

export function comparisonView(
  data: CompareResponse,
  metadata: readonly ChannelOption[],
  fallbackColor: string,
) {
  const descriptors = new Map(metadata.map(item => [item.id, item]));
  const channels: CompareChannelView[] = data.breakdown.map(row => {
    const known = descriptors.get(row.channel);
    const descriptor = known
      ? known
      : channelPresentation({ key: row.channel }, fallbackColor);
    return { ...descriptor, left: row.left, right: row.right };
  });
  const max = channels.reduce(
    (highest, row) =>
      Math.max(highest, row.left.humanScans, row.right.humanScans),
    0,
  );
  return {
    left: data.left,
    right: data.right,
    period: data.period,
    channels,
    max,
  };
}

export function comparisonInsight(
  left: CompareResponse['left'],
  right: CompareResponse['right'],
) {
  const leftScans = left.totals.humanScans;
  const rightScans = right.totals.humanScans;
  if (leftScans === 0 && rightScans === 0) {
    return 'Both stores recorded no human scans during the selected period.';
  }
  if (leftScans === rightScans) {
    return `Both stores recorded ${formatScans(
      leftScans,
    )} during the selected period.`;
  }
  if (rightScans === 0) {
    return `${left.storeName} recorded ${formatScans(leftScans)} while ${
      right.storeName
    } recorded 0. A percentage difference is unavailable because the comparison baseline is zero.`;
  }
  const difference = leftScans - rightScans;
  const relative = Math.abs(difference) / rightScans;
  if (difference > 0) {
    return `${left.storeName} recorded ${formatScans(difference)} more than ${
      right.storeName
    } (${formatPercent(relative)} more).`;
  }
  return `${left.storeName} recorded ${formatScans(
    Math.abs(difference),
  )} fewer than ${right.storeName} (${formatPercent(relative)} fewer).`;
}

export function flattenCompareStorePages(pages: readonly CompareStoresPage[]) {
  const seen = new Set<string>();
  const rows: CompareStoreRow[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      rows.push(item);
    }
  }
  return rows;
}

export function nextCompareStoreCursor(
  page: CompareStoresPage,
  cursors: readonly (string | null)[],
) {
  return page.nextCursor && !cursors.includes(page.nextCursor)
    ? page.nextCursor
    : undefined;
}
