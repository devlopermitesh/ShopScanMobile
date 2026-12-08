import { z } from 'zod';
import { channelTokenSchema } from '@/features/channels/schemas/channels.schema';
import { addCalendarDays, calendarDays } from '../utils/calendar';

const date = z.iso.date();

const presetDate = z.object({
  range: z.enum(['today', '7d', '30d']),
});
const customDate = z
  .object({
    range: z.literal('custom'),
    from: date,
    to: date,
  })
  .refine(
    ({ from, to }) => from < to && calendarDays(from, to) <= 366,
    'Select up to 366 calendar days',
  );

export const analyticsDateRangeSchema = z.union([presetDate, customDate]);
export const analyticsFiltersSchema = z.union([
  presetDate.extend({ channel: channelTokenSchema }),
  customDate.safeExtend({ channel: channelTokenSchema }),
]);
export const customRangeSchema = z
  .object({ start: date, end: date })
  .refine(({ start, end }) => start <= end && calendarDays(start, end) < 366)
  .transform(({ start, end }) => ({
    from: start,
    to: addCalendarDays(end, 1),
  }));

export type AnalyticsFilters = z.infer<typeof analyticsFiltersSchema>;
export type AnalyticsDateRange = z.infer<typeof analyticsDateRangeSchema>;
