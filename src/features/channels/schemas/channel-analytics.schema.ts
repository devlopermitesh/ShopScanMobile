import { z } from 'zod';
import { channelTokenSchema } from './channels.schema';

const scans = z.int().nonnegative();
const name = z.string().min(1);
const date = z.iso.date();
const totals = z.object({ rawHits: scans, humanScans: scans });
const dailyPoint = totals.extend({ date });
const channelSlice = totals.extend({
  channel: channelTokenSchema,
  name: name.optional(),
  accent: z.string().optional(),
  icon: z.string().optional(),
});
const storeRef = z.object({
  storeId: name,
  storeName: name,
  humanScans: scans,
});
const storeRow = totals.extend({
  storeId: name,
  storeName: name,
  city: z.string().nullable(),
  isActive: z.boolean(),
  previous: totals,
  changePct: z.number(),
  channelMix: z.array(channelSlice),
  activeQrCount: scans.optional(),
});

function distinct<T>(items: readonly T[], key: (item: T) => string | number) {
  return new Set(items.map(key)).size === items.length;
}

export const channelAnalyticsSchema = z
  .object({
    channel: channelTokenSchema,
    channelName: name,
    channelAccent: z.string(),
    period: z.object({ from: date, to: date, timezone: z.string().min(1) }),
    totals,
    comparison: z.object({
      current: totals,
      previous: totals,
      rawHitChangePct: z.number(),
      humanScanChangePct: z.number(),
    }),
    bestStore: storeRef.nullable(),
    lowestStore: storeRef.nullable(),
    dailySeries: z.array(dailyPoint),
    stores: z.array(storeRow),
  })
  .refine(
    ({ period, dailySeries }) =>
      period.from < period.to &&
      distinct(dailySeries, item => item.date) &&
      dailySeries.every(
        item => item.date >= period.from && item.date < period.to,
      ),
    'Invalid channel analytics period or duplicate observations',
  )
  .refine(
    ({ stores }) => distinct(stores, item => item.storeId),
    'Duplicate stores in channel analytics',
  );

export type ChannelAnalytics = z.infer<typeof channelAnalyticsSchema>;
