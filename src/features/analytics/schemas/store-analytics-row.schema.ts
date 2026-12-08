import { z } from 'zod';
import { channelTokenSchema } from '@/features/channels/schemas/channels.schema';

const scans = z.int().nonnegative();
const name = z.string().min(1);
export const totals = z.object({ rawHits: scans, humanScans: scans });
export const channelSlice = totals.extend({
  channel: channelTokenSchema,
  name: name.optional(),
  accent: z.string().optional(),
  icon: z.string().optional(),
});
export const storeAnalyticsRowSchema = totals.extend({
  storeId: name,
  storeName: name,
  city: z.string().nullable(),
  isActive: z.boolean(),
  previous: totals,
  changePct: z.number(),
  channelMix: z.array(channelSlice),
  activeQrCount: scans.optional(),
});

export type StoreAnalyticsRow = z.infer<typeof storeAnalyticsRowSchema>;
export type AnalyticsChannelSlice = z.infer<typeof channelSlice>;
