import { useIsFocused } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import {
  infiniteQueryOptions,
  skipToken,
  useInfiniteQuery,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsFilters } from '@/features/analytics/hooks/useAnalyticsFilters';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { useFiltersStore } from '@/store/filters.store';
import { getStores } from '../api/stores-analytics.api';
import {
  storesRequestSchema,
  type StoresPage,
  type StoresRequest,
} from '../schemas/stores-analytics.schema';
import {
  flattenStorePages,
  getNextStoreCursor,
} from '../utils/stores-presentation';

export const storeSearchDebounceMs = 350;

export function useDebouncedStoreSearch(value: string) {
  const search = value.trim();
  const [committed, setCommitted] = useState(search);

  useEffect(() => {
    if (!search) {
      setCommitted('');
      return;
    }
    const timer = setTimeout(() => setCommitted(search), storeSearchDebounceMs);
    return () => clearTimeout(timer);
  }, [search]);

  return {
    search: search ? committed : '',
    isDebouncing: !!search && search !== committed,
  };
}

export function storesLeaderboardOptions(
  workspace: VerifiedWorkspace | undefined,
  request: StoresRequest | null,
  getToken: (() => Promise<string>) | undefined,
) {
  const enabled = Boolean(
    workspace?.userId &&
      workspace.companyId &&
      workspace.permissions.includes('reports:read'),
  );
  return infiniteQueryOptions<
    StoresPage,
    Error,
    InfiniteData<StoresPage, string | null>,
    QueryKey,
    string | null
  >({
    queryKey:
      workspace && request
        ? queryKeys.analytics.stores(workspace.userId, workspace.companyId, {
            ...request.filters,
            search: request.search || undefined,
            sort: request.sort,
            limit: request.limit,
          })
        : ['workspace', 'unverified', 'stores-leaderboard'],
    queryFn:
      enabled && request && getToken
        ? ({ signal, pageParam }) =>
            getStores(request, pageParam, getToken, signal)
        : skipToken,
    initialPageParam: null,
    getNextPageParam: (page, _pages, _cursor, pageParams) =>
      getNextStoreCursor(page, pageParams),
    staleTime: 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}

export function useStoresLeaderboard() {
  const focused = useIsFocused();
  const filters = useAnalyticsFilters();
  const { access, channels } = filters;
  const searchInput = useFiltersStore(state => state.storeSearch);
  const sort = useFiltersStore(state => state.storeSort);
  const { search, isDebouncing } = useDebouncedStoreSearch(searchInput);
  const request = useMemo(() => {
    const parsed = storesRequestSchema.safeParse({
      filters: filters.request,
      search,
      sort,
      limit: 20,
    });
    return parsed.success && !isDebouncing ? parsed.data : null;
  }, [filters.request, search, sort, isDebouncing]);
  const leaderboard = useInfiniteQuery({
    ...storesLeaderboardOptions(access?.workspace, request, access?.getToken),
    enabled: focused ? undefined : false,
  });
  const denial = useAnalyticsDenial(access, leaderboard.error, channels.error);
  const rows = useMemo(
    () => flattenStorePages(leaderboard.data?.pages ?? []),
    [leaderboard.data?.pages],
  );

  return {
    ...filters,
    focused,
    request,
    search,
    searchInput,
    isDebouncing,
    sort,
    leaderboard,
    rows,
    denial,
  };
}
