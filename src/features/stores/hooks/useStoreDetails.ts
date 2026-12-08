import { useState } from 'react';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/client/api-error';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsEnvironment } from '@/features/analytics/hooks/useAnalyticsFilters';
import {
  analyticsFiltersSchema,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getStoreDetails } from '../api/store-details.api';
import { storeIdSchema } from '../schemas/store-details.schema';

export const defaultStoreFilters: AnalyticsFilters = {
  range: '30d',
  channel: 'all',
};

export function storeDetailsOptions(
  workspace: VerifiedWorkspace | undefined,
  storeId: string,
  filters: AnalyticsFilters,
  getToken: (() => Promise<string>) | undefined,
) {
  const validId = storeIdSchema.safeParse(storeId);
  const canonical = analyticsFiltersSchema.safeParse(filters);
  const authorized =
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('reports:read') &&
    getToken;
  return queryOptions({
    queryKey:
      authorized && validId.success && canonical.success
        ? queryKeys.analytics.storeDetail(
            workspace.userId,
            workspace.companyId,
            validId.data,
            canonical.data,
          )
        : ['workspace', 'unverified', 'store-detail'],
    queryFn:
      authorized && validId.success && canonical.success
        ? ({ signal }) =>
            getStoreDetails(validId.data, canonical.data, getToken, signal)
        : skipToken,
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useStoreDetails(
  storeId: string,
  initialFilters?: AnalyticsFilters,
) {
  const [filters, setFilters] = useState<AnalyticsFilters>(() => {
    const parsed = analyticsFiltersSchema.safeParse(initialFilters);
    return parsed.success ? parsed.data : defaultStoreFilters;
  });
  const environment = useAnalyticsEnvironment('all');
  const { access, channels } = environment;
  const query = useQuery(
    storeDetailsOptions(access?.workspace, storeId, filters, access?.getToken),
  );
  const denial = useAnalyticsDenial(access, query.error, channels.error);
  const missingStore =
    !storeIdSchema.safeParse(storeId).success ||
    (query.error instanceof ApiError && query.error.status === 404);

  return {
    ...environment,
    filters,
    setFilters,
    query,
    denial,
    missingStore,
  };
}
