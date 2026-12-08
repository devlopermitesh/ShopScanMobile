import { z } from 'zod';
import { channelTokenSchema } from '@/features/channels/schemas/channels.schema';
import {
  channelSlice,
  totals,
} from '@/features/analytics/schemas/store-analytics-row.schema';
import { calendarDays } from '@/features/analytics/utils/calendar';

export const storeIdSchema = z
  .string()
  .min(1)
  .refine(id => {
    if (
      id.trim() !== id ||
      id === '.' ||
      id === '..' ||
      id.includes('/') ||
      id.includes('\\')
    ) {
      return false;
    }
    return Array.from(id).every(char => {
      const code = char.codePointAt(0) ?? 0;
      return code >= 32 && code !== 127 && !(code >= 0xd800 && code <= 0xdfff);
    });
  }, 'Invalid store identifier');

const date = z.iso.date();
const dailyPoint = totals.extend({ date });
const comparison = z.object({
  current: totals,
  previous: totals,
  rawHitChangePct: z.number(),
  humanScanChangePct: z.number(),
});

function distinct<T>(items: readonly T[], key: (item: T) => string | number) {
  return new Set(items.map(key)).size === items.length;
}

export const storeDetailsSchema = z
  .object({
    store: z.object({
      id: storeIdSchema,
      name: z.string().min(1),
      city: z.string().nullable(),
      isActive: z.boolean(),
      deletedAt: z.iso.datetime().nullable(),
    }),
    period: z.object({ from: date, to: date, timezone: z.string().min(1) }),
    totals,
    comparison,
    rank: z.int().positive().nullable(),
    dailySeries: z.array(dailyPoint),
    channels: z
      .array(channelSlice)
      .refine(rows => distinct(rows, item => item.channel)),
    channelTrends: z
      .array(
        z.object({
          channel: channelTokenSchema,
          scans: z.array(dailyPoint),
          changePct: z.number(),
        }),
      )
      .refine(rows => distinct(rows, item => item.channel)),
    byHour: z
      .array(totals.extend({ hour: z.int().min(0).max(23) }))
      .refine(rows => distinct(rows, item => item.hour)),
    deviceSplit: z
      .array(totals.extend({ deviceType: z.string().min(1) }))
      .refine(rows => distinct(rows, item => item.deviceType)),
  })
  .refine(({ period, dailySeries, channelTrends }) => {
    const valid = (rows: readonly { date: string }[]) =>
      distinct(rows, item => item.date) &&
      rows.every(item => item.date >= period.from && item.date < period.to);
    return (
      period.from < period.to &&
      calendarDays(period.from, period.to) <= 366 &&
      valid(dailySeries) &&
      channelTrends.every(trend => valid(trend.scans))
    );
  }, 'Invalid store analytics period or duplicate observations');

export type StoreDetails = z.infer<typeof storeDetailsSchema>;
