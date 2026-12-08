import { useEffect, useMemo, useState } from 'react';
import {
  infiniteQueryOptions,
  skipToken,
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsOnline } from '@/features/analytics/hooks/useAnalyticsFilters';
import { useDebouncedStoreSearch } from '@/features/stores/hooks/useStoresLeaderboard';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getCompareStoresPage } from '../api/compare.api';
import {
  compareStoreSearchSchema,
  type CompareStoresPage,
} from '../schemas/compare.schema';
import {
  flattenCompareStorePages,
  nextCompareStoreCursor,
} from '../utils/compare.mapper';

export function compareStorePickerOptions(
  workspace: VerifiedWorkspace | undefined,
  search: string | null,
  getToken: (() => Promise<string>) | undefined,
  enabled: boolean,
) {
  const userId = workspace?.userId;
  const companyId = workspace?.companyId;
  const term = compareStoreSearchSchema.safeParse(search);
  const authorized =
    enabled &&
    userId &&
    companyId &&
    workspace?.permissions.includes('reports:read') &&
    getToken &&
    term.success;
  return infiniteQueryOptions<
    CompareStoresPage,
    Error,
    InfiniteData<CompareStoresPage, string | null>,
    QueryKey,
    string | null
  >({
    queryKey: authorized
      ? queryKeys.storeOptions(userId, companyId, term.data)
      : ['workspace', 'unverified', 'store-options'],
    queryFn: authorized
      ? ({ signal, pageParam }) =>
          getCompareStoresPage(
            term.data,
            pageParam ?? null,
            companyId,
            getToken,
            signal,
          )
      : skipToken,
    initialPageParam: null,
    getNextPageParam: (page, _pages, _cursor, cursors) =>
      nextCompareStoreCursor(page, cursors),
    enabled: Boolean(authorized),
    staleTime: 2 * 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useCompareStorePicker(open: boolean) {
  const access = useVerifiedWorkspace();
  const client = useQueryClient();
  const online = useAnalyticsOnline();
  const [input, setInput] = useState('');
  const { search, isDebouncing } = useDebouncedStoreSearch(input);
  const options = compareStorePickerOptions(
    access?.workspace,
    isDebouncing ? null : search,
    access?.getToken,
    open,
  );
  const query = useInfiniteQuery(options);
  const denial = useAnalyticsDenial(access, query.error, null);
  const rows = useMemo(
    () => flattenCompareStorePages(query.data?.pages ?? []),
    [query.data?.pages],
  );

  useEffect(() => {
    if (!open) {
      setInput('');
    }
  }, [open]);

  return {
    access,
    input,
    setInput,
    search,
    isDebouncing,
    denial,
    offline: !online || query.fetchStatus === 'paused',
    query,
    rows,
    reload: () =>
      client.resetQueries({ queryKey: options.queryKey, exact: true }),
  };
}
