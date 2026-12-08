import { useState } from 'react';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/client/api-error';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsEnvironment } from '@/features/analytics/hooks/useAnalyticsFilters';
import {
  analyticsDateRangeSchema,
  type AnalyticsDateRange,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getChannelAnalytics } from '../api/channel-analytics.api';
import { channelKeySchema } from '../schemas/channels.schema';

export const defaultChannelRange: AnalyticsDateRange = { range: '30d' };

export function initialChannelRange(
  initialFilters?: AnalyticsFilters,
): AnalyticsDateRange {
  if (!initialFilters) {
    return defaultChannelRange;
  }
  const candidate =
    initialFilters.range === 'custom'
      ? {
          range: 'custom' as const,
          from: initialFilters.from,
          to: initialFilters.to,
        }
      : { range: initialFilters.range };
  const parsed = analyticsDateRangeSchema.safeParse(candidate);
  return parsed.success ? parsed.data : defaultChannelRange;
}

export function channelDetailsOptions(
  workspace: VerifiedWorkspace | undefined,
  channel: string,
  range: AnalyticsDateRange | null,
  getToken: (() => Promise<string>) | undefined,
) {
  const validChannel = channelKeySchema.safeParse(channel);
  const canonical = range ? analyticsDateRangeSchema.safeParse(range) : null;
  const authorized =
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('reports:read') &&
    getToken;
  return queryOptions({
    queryKey:
      authorized && validChannel.success && canonical?.success
        ? queryKeys.analytics.channelDetail(
            workspace.userId,
            workspace.companyId,
            validChannel.data,
            canonical.data,
          )
        : ['workspace', 'unverified', 'channel-detail'],
    queryFn:
      authorized && validChannel.success && canonical?.success
        ? ({ signal }) =>
            getChannelAnalytics(
              validChannel.data,
              canonical.data,
              getToken,
              signal,
            )
        : skipToken,
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useChannelDetails(
  channel: string,
  initialFilters?: AnalyticsFilters,
) {
  const environment = useAnalyticsEnvironment('all');
  const { access, channels } = environment;
  const [range, setRange] = useState<AnalyticsDateRange>(() =>
    initialChannelRange(initialFilters),
  );
  const query = useQuery(
    channelDetailsOptions(access?.workspace, channel, range, access?.getToken),
  );
  const denial = useAnalyticsDenial(access, query.error, channels.error);
  const validChannel = channelKeySchema.safeParse(channel);
  const missingChannel =
    !validChannel.success ||
    (query.error instanceof ApiError && query.error.status === 404);

  return {
    ...environment,
    range,
    setRange,
    query,
    denial,
    missingChannel,
  };
}
