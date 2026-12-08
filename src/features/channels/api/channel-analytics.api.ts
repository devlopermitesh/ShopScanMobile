import { getAuthenticatedJson } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { API_ENDPOINTS } from '@/api/endpoints';
import { analyticsDateParams } from '@/features/analytics/api/analytics-params';
import type { AnalyticsDateRange } from '@/features/analytics/schemas/analytics-filters.schema';
import { channelAnalyticsSchema } from '../schemas/channel-analytics.schema';
import { channelKeySchema } from '../schemas/channels.schema';

export function channelAnalyticsPath(
  channel: string,
  range: AnalyticsDateRange,
) {
  const key = encodeURIComponent(channelKeySchema.parse(channel));
  return `${API_ENDPOINTS.analytics.channels}/${key}?${analyticsDateParams(
    range,
  ).toString()}`;
}

export async function getChannelAnalytics(
  channel: string,
  range: AnalyticsDateRange,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const data = channelAnalyticsSchema.parse(
    await getAuthenticatedJson(
      channelAnalyticsPath(channel, range),
      getToken,
      signal,
    ),
  );
  if (data.channel !== channel) {
    throw new ApiError({
      message: 'Channel not found',
      code: 'NOT_FOUND',
      status: 404,
    });
  }
  return data;
}
