import { z } from 'zod';
import { analyticsFiltersSchema } from '@/features/analytics/schemas/analytics-filters.schema';
import { calendarDays } from '@/features/analytics/utils/calendar';
import { channelKeySchema } from '@/features/channels/schemas/channels.schema';
import { storeIdSchema } from '@/features/stores/schemas/store-details.schema';

const date = z.iso.date();

export const compareTotalsSchema = z.object({
  rawHits: z.int().nonnegative(),
  humanScans: z.int().nonnegative(),
});

const compareStoreSchema = z.object({
  storeId: storeIdSchema,
  storeName: z.string().min(1),
  totals: compareTotalsSchema,
});

const compareChannelSchema = z.object({
  channel: channelKeySchema,
  left: compareTotalsSchema,
  right: compareTotalsSchema,
});

function distinct<T>(items: readonly T[], key: (item: T) => string) {
  return new Set(items.map(key)).size === items.length;
}

export const compareResponseSchema = z
  .object({
    period: z.object({
      from: date,
      to: date,
      timezone: z.string().min(1),
    }),
    left: compareStoreSchema,
    right: compareStoreSchema,
    breakdown: z
      .array(compareChannelSchema)
      .refine(rows => distinct(rows, row => row.channel), 'Duplicate channel'),
  })
  .refine(
    ({ period }) =>
      period.from < period.to && calendarDays(period.from, period.to) <= 366,
    'Invalid comparison period',
  )
  .refine(({ left, right }) => left.storeId !== right.storeId, 'Duplicate store');

export const compareRequestSchema = z
  .object({
    left: storeIdSchema,
    right: storeIdSchema,
    filters: analyticsFiltersSchema,
  })
  .refine(value => value.left !== value.right, 'Choose two different stores');

export const compareStoreSearchSchema = z.string().trim().max(80);

export const compareStoreCursorSchema = z.string().min(1);

export const compareStoreRowSchema = z.object({
  id: storeIdSchema,
  companyId: z.string().min(1),
  name: z.string().min(1),
  city: z.string().nullable(),
  isActive: z.boolean(),
});

export const compareStoresPageSchema = z.object({
  items: z
    .array(compareStoreRowSchema)
    .refine(rows => distinct(rows, row => row.id), 'Duplicate store'),
  nextCursor: compareStoreCursorSchema.nullable(),
});

export type CompareTotals = z.infer<typeof compareTotalsSchema>;
export type CompareResponse = z.infer<typeof compareResponseSchema>;
export type CompareRequest = z.infer<typeof compareRequestSchema>;
export type CompareStoreRow = z.infer<typeof compareStoreRowSchema>;
export type CompareStoresPage = z.infer<typeof compareStoresPageSchema>;
