import { z } from 'zod';
import { channelKeySchema } from '@/features/channels/schemas/channels.schema';
import { storeIdSchema } from '@/features/stores/schemas/store-details.schema';

export const qrListLimit = 200;
const label = z.string().min(1);
export const qrIdSchema = z.string().regex(/^[A-Za-z0-9_-]+$/);
export const qrFormatSchema = z.enum(['png', 'svg']);
export const qrStatusSchema = z.enum(['ACTIVE', 'PAUSED', 'ARCHIVED']);

export const qrCodeSchema = z.object({
  id: qrIdSchema,
  storeId: storeIdSchema,
  storeName: label,
  city: z.string().nullable(),
  storeActive: z.boolean(),
  channelId: label,
  channel: channelKeySchema,
  channelName: label,
  channelIcon: z.string(),
  channelAccent: z.string(),
  slug: label,
  shortUrl: label,
  destinationUrl: label,
  status: qrStatusSchema,
  isDemoDestination: z.boolean(),
});

export const qrListSchema = z.object({
  items: z.array(qrCodeSchema).max(qrListLimit),
});

export const qrFiltersSchema = z.object({
  search: z.string().trim().max(80).default(''),
  channelId: label.optional(),
  storeId: storeIdSchema.optional(),
  limit: z.int().min(1).max(qrListLimit).default(qrListLimit),
});

export type QrRecord = z.infer<typeof qrCodeSchema>;
export type QrFilters = z.infer<typeof qrFiltersSchema>;
export type QrFormat = z.infer<typeof qrFormatSchema>;
