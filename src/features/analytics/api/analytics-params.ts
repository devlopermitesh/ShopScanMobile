import {
  analyticsFiltersSchema,
  analyticsDateRangeSchema,
  type AnalyticsDateRange,
  type AnalyticsFilters,
} from '../schemas/analytics-filters.schema';

export function analyticsParams(input: AnalyticsFilters) {
  const { channel, ...dates } = analyticsFiltersSchema.parse(input);
  return dateParams(dates, channel);
}

export function analyticsDateParams(input: AnalyticsDateRange) {
  return dateParams(analyticsDateRangeSchema.parse(input));
}

function dateParams(dates: AnalyticsDateRange, channel?: string) {
  const params = new URLSearchParams({ range: dates.range });
  if (channel) params.set('channel', channel);
  if (dates.range === 'custom') {
    params.set('from', dates.from);
    params.set('to', dates.to);
  }
  return params;
}
