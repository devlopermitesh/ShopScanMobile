import { z } from 'zod';
import { analyticsFiltersSchema } from '@/features/analytics/schemas/analytics-filters.schema';
import { storeAnalyticsRowSchema } from '@/features/analytics/schemas/store-analytics-row.schema';

export const storeSearchMaxLength = 80;
export const storeLeaderboardSortSchema = z.enum(['most', 'least', 'fastest']);

export const storesRequestSchema = z.object({
  filters: analyticsFiltersSchema,
  search: z.string().trim().max(storeSearchMaxLength).optional(),
  sort: storeLeaderboardSortSchema,
  limit: z.int().min(1).max(50),
});

export const storeCursorSchema = z.string().min(1);

export const storesPageSchema = z.object({
  items: z.array(
    storeAnalyticsRowSchema.refine(
      item =>
        new Set(item.channelMix.map(slice => slice.channel)).size ===
        item.channelMix.length,
      'Duplicate store channel',
    ),
  ),
  nextCursor: storeCursorSchema.nullable(),
});

export type StoresRequest = z.infer<typeof storesRequestSchema>;
export type StoresPage = z.infer<typeof storesPageSchema>;
