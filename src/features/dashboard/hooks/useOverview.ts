import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsFilters } from '@/features/analytics/hooks/useAnalyticsFilters';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getOverview } from '../api/overview.api';
import type { OverviewRequest } from '../schemas/overview.schema';

export function overviewQueryOptions(
  workspace: VerifiedWorkspace | undefined,
  request: OverviewRequest | null,
  getToken: (() => Promise<string>) | undefined,
) {
  return queryOptions({
    queryKey:
      workspace && request
        ? queryKeys.analytics.overview(
            workspace.userId,
            workspace.companyId,
            request,
          )
        : ['workspace', 'unverified', 'overview'],
    queryFn:
      workspace?.permissions.includes('reports:read') && request && getToken
        ? ({ signal }) => getOverview(request, getToken, signal)
        : skipToken,
    staleTime: 30_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useOverview() {
  const filters = useAnalyticsFilters();
  const { access, request, channels } = filters;
  const overview = useQuery(
    overviewQueryOptions(access?.workspace, request, access?.getToken),
  );
  const denial = useAnalyticsDenial(access, overview.error, channels.error);

  return { ...filters, overview, denial };
}
