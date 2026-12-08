import type { ChartPoint } from '@/components/charts/chart.types';
import type { Overview } from '../schemas/overview.schema';
import {
  addCalendarDays,
  calendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';

export function dailyPoints({ dailySeries, period }: Overview): ChartPoint[] {
  if (!dailySeries.length) {
    return [];
  }
  const counts = new Map(
    dailySeries.map(({ date, humanScans }) => [date, humanScans]),
  );
  return Array.from(
    { length: calendarDays(period.from, period.to) },
    (_, offset) => {
      const id = addCalendarDays(period.from, offset);
      return {
        id,
        label: formatCalendarDate(id),
        value: counts.get(id) ?? null,
      };
    },
  );
}

export { channelSlices } from '@/features/analytics/utils/channel-slices';
export {
  formatCount,
  formatNumber,
  formatPercent,
  formatScans,
  presentGrowth,
} from '@/features/analytics/utils/analytics-format';
