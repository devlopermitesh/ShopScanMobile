import { z } from 'zod';
import { channelTokenSchema } from '@/features/channels/schemas/channels.schema';
import { calendarDays } from '@/features/analytics/utils/calendar';
import {
  channelSlice,
  storeAnalyticsRowSchema,
  totals,
} from '@/features/analytics/schemas/store-analytics-row.schema';

const date = z.iso.date();
const scans = z.int().nonnegative();
const name = z.string().min(1);
const period = z.object({ from: date, to: date, timezone: name });
const topStore = z.object({
  storeId: name,
  storeName: name,
  humanScans: scans,
});
const comparison = z.object({
  current: totals,
  previous: totals,
  rawHitChangePct: z.number(),
  humanScanChangePct: z.number(),
});
export const overviewSchema = z
  .object({
    period,
    totals,
    topStore: topStore.nullable(),
    topChannel: z
      .object({ channel: channelTokenSchema, humanScans: scans })
      .nullable(),
    topChannelLabel: name.optional(),
    comparison,
    dailySeries: z.array(totals.extend({ date })),
    channelSplit: z.array(channelSlice),
    deviceSplit: z.array(
      totals.extend({
        deviceType: z.enum(['MOBILE', 'DESKTOP', 'TABLET', 'OTHER']),
      }),
    ),
    topStores: z.array(storeAnalyticsRowSchema).max(5),
  })
  .refine(
    ({ period: range, dailySeries, channelSplit }) =>
      range.from < range.to &&
      calendarDays(range.from, range.to) <= 366 &&
      dailySeries.every(
        point => point.date >= range.from && point.date < range.to,
      ) &&
      new Set(dailySeries.map(point => point.date)).size ===
        dailySeries.length &&
      new Set(channelSplit.map(slice => slice.channel)).size ===
        channelSplit.length,
    'Invalid analytics period or duplicate observations',
  );

export type Overview = z.infer<typeof overviewSchema>;
export type { AnalyticsFilters as OverviewRequest } from '@/features/analytics/schemas/analytics-filters.schema';
export {
  analyticsFiltersSchema as overviewRequestSchema,
  customRangeSchema,
} from '@/features/analytics/schemas/analytics-filters.schema';
