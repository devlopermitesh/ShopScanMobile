import { useState } from 'react';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/client/api-error';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsEnvironment } from '@/features/analytics/hooks/useAnalyticsFilters';
import {
  analyticsFiltersSchema,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import { storeIdSchema } from '@/features/stores/schemas/store-details.schema';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getStoreComparison } from '../api/compare.api';

export const defaultComparisonFilters: AnalyticsFilters = {
  range: '30d',
  channel: 'all',
};

export function initialComparisonFilters(
  initialFilters?: AnalyticsFilters,
): AnalyticsFilters {
  const parsed = analyticsFiltersSchema.safeParse(initialFilters);
  return parsed.success ? parsed.data : defaultComparisonFilters;
}

export function comparisonOptions(
  workspace: VerifiedWorkspace | undefined,
  leftStoreId: string,
  rightStoreId: string,
  filters: AnalyticsFilters,
  getToken: (() => Promise<string>) | undefined,
) {
  const left = storeIdSchema.safeParse(leftStoreId);
  const right = storeIdSchema.safeParse(rightStoreId);
  const canonical = analyticsFiltersSchema.safeParse(filters);
  const distinct = left.success && right.success && left.data !== right.data;
  const authorized =
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('reports:read') &&
    getToken;
  const valid = authorized && distinct && canonical.success;
  return queryOptions({
    queryKey: valid
      ? queryKeys.analytics.compare(
          workspace.userId,
          workspace.companyId,
          left.data,
          right.data,
          canonical.data,
        )
      : ['workspace', 'unverified', 'compare'],
    queryFn: valid
      ? ({ signal }) =>
          getStoreComparison(
            {
              left: left.data,
              right: right.data,
              filters: canonical.data,
            },
            getToken,
            signal,
          )
      : skipToken,
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useStoreComparison(
  leftStoreId: string,
  rightStoreId: string,
  initialFilters?: AnalyticsFilters,
) {
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    initialComparisonFilters(initialFilters),
  );
  const environment = useAnalyticsEnvironment('all');
  const { access, channels } = environment;
  const query = useQuery(
    comparisonOptions(
      access?.workspace,
      leftStoreId,
      rightStoreId,
      filters,
      access?.getToken,
    ),
  );
  const denial = useAnalyticsDenial(access, query.error, channels.error);
  const validLeft = storeIdSchema.safeParse(leftStoreId).success;
  const validRight = storeIdSchema.safeParse(rightStoreId).success;
  const missingPair =
    !validLeft ||
    !validRight ||
    leftStoreId === rightStoreId ||
    (query.error instanceof ApiError && query.error.status === 404);

  return {
    ...environment,
    filters,
    setFilters,
    query,
    denial,
    missingPair,
  };
}
