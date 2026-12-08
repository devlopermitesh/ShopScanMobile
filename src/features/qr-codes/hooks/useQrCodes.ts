import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsEnvironment } from '@/features/analytics/hooks/useAnalyticsFilters';
import { useDebouncedStoreSearch } from '@/features/stores/hooks/useStoresLeaderboard';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getQrCodes } from '../api/qr-codes.api';
import { qrFiltersSchema, type QrFilters } from '../schemas/qr-codes.schema';

export function qrListOptions(
  workspace: VerifiedWorkspace | undefined,
  input: Partial<QrFilters> | null,
  getToken: (() => Promise<string>) | undefined,
) {
  const filters = qrFiltersSchema.safeParse(input);
  const authorized =
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('links:read') &&
    getToken;
  return queryOptions({
    queryKey:
      authorized && filters.success
        ? queryKeys.qrCodes(workspace.userId, workspace.companyId, filters.data)
        : ['workspace', 'unverified', 'qr-list'],
    queryFn:
      authorized && filters.success
        ? ({ signal }) => getQrCodes(filters.data, getToken, signal)
        : skipToken,
    staleTime: 120_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useQrCodes(input: string, channelId: string | null) {
  const environment = useAnalyticsEnvironment('all');
  const { access, channels } = environment;
  const { search, isDebouncing } = useDebouncedStoreSearch(input);
  const query = useQuery(
    qrListOptions(
      access?.workspace,
      isDebouncing ? null : { search, channelId: channelId ?? undefined },
      access?.getToken,
    ),
  );
  const denial = useAnalyticsDenial(access, query.error, channels.error, false);
  return { ...environment, query, denial, search, isDebouncing };
}
