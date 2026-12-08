import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Store } from 'lucide-react-native';
import { ApiError } from '@/api/client/api-error';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import type { StoreAnalyticsRow } from '@/features/analytics/schemas/store-analytics-row.schema';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type { StoresStackParamList } from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { useFiltersStore } from '@/store/filters.store';
import { spacing } from '@/theme';
import { StoreLeaderboardCard } from '../components/StoreLeaderboardCard';
import { StoreLeaderboardFilters } from '../components/StoreLeaderboardFilters';
import { useStoresLeaderboard } from '../hooks/useStoresLeaderboard';
import { leaderboardChannels } from '../utils/stores-presentation';

const keyExtractor = (row: StoreAnalyticsRow) => row.storeId;

export function StoresLeaderboardScreen({
  navigation,
}: NativeStackScreenProps<StoresStackParamList, typeof ROUTES.StoresHome>) {
  const {
    theme: { colors },
  } = useAppTheme();
  const {
    access,
    focused,
    channels,
    canReadChannels,
    channelDenied,
    selectedChannel,
    online,
    denial,
    leaderboard,
    rows,
    request,
    search,
    searchInput,
    isDebouncing,
    sort,
  } = useStoresLeaderboard();
  const setSearch = useFiltersStore(state => state.setStoreSearch);
  const reset = useFiltersStore(state => state.resetLeaderboardFilters);
  const [refreshing, setRefreshing] = useState(false);
  const operation = useRef<'refresh' | 'next' | null>(null);
  const metadata = useMemo(
    () =>
      (channelDenied ? [] : channels.data ?? []).map(channel =>
        channelPresentation(channel, colors.textMuted),
      ),
    [channelDenied, channels.data, colors.textMuted],
  );
  const legend = useMemo(
    () =>
      leaderboardChannels(rows, metadata, selectedChannel, colors.textMuted),
    [rows, metadata, selectedChannel, colors.textMuted],
  );
  const openStore = useCallback(
    (storeId: string) => {
      navigation.push(ROUTES.StoreDetails, {
        storeId,
        initialFilters: request?.filters,
      });
    },
    [navigation, request?.filters],
  );
  const renderItem = useCallback<ListRenderItem<StoreAnalyticsRow>>(
    ({ item, index }) => (
      <StoreLeaderboardCard
        row={item}
        position={index + 1}
        channels={legend}
        onOpen={openStore}
      />
    ),
    [legend, openStore],
  );

  const offline = !online || leaderboard.fetchStatus === 'paused';
  const canReset =
    !!searchInput ||
    request?.filters.range !== '30d' ||
    selectedChannel !== 'all' ||
    sort !== 'most';
  const page = leaderboard.data?.pages.at(-1);
  const repeatedCursor = !!page?.nextCursor && !leaderboard.hasNextPage;
  const invalidCursor =
    leaderboard.isFetchNextPageError &&
    leaderboard.error instanceof ApiError &&
    leaderboard.error.status === 400;

  const refresh = async () => {
    if (
      !focused ||
      operation.current ||
      !request ||
      !access ||
      denial ||
      offline
    )
      return;
    operation.current = 'refresh';
    setRefreshing(true);
    try {
      await Promise.allSettled([
        leaderboard.refetch({ cancelRefetch: false }),
        ...(canReadChannels
          ? [channels.refetch({ cancelRefetch: false })]
          : []),
      ]);
    } finally {
      operation.current = null;
      setRefreshing(false);
    }
  };

  const loadMore = async (retry = false) => {
    if (
      !focused ||
      operation.current ||
      offline ||
      denial ||
      !leaderboard.hasNextPage ||
      leaderboard.isFetching ||
      (leaderboard.isFetchNextPageError && !retry)
    )
      return;
    operation.current = 'next';
    try {
      await leaderboard.fetchNextPage({ cancelRefetch: false });
    } finally {
      operation.current = null;
    }
  };

  if (!access || denial) {
    return (
      <ScreenContainer edges={['left', 'right']}>
        <LoadingState label="Checking workspace access" />
      </ScreenContainer>
    );
  }

  const filterHeader = (
    <View style={styles.section}>
      <StoreLeaderboardFilters
        timezone={access.workspace.timezone}
        channels={metadata}
        legend={legend}
        selectedChannel={selectedChannel}
        search={searchInput}
        sort={sort}
        loaded={rows.length}
      />
      {(!canReadChannels || channels.isError) && (
        <AppText variant="caption" tone="textSecondary">
          Channel filters are unavailable.
        </AppText>
      )}
      {canReadChannels && !offline && channels.isPending && (
        <LoadingState label="Loading channels" />
      )}
      {channels.isSuccess && metadata.length === 0 && (
        <AppText variant="caption" tone="textSecondary">
          No active channels are available.
        </AppText>
      )}
      {offline && (
        <OfflineBanner
          message={
            rows.length
              ? 'You’re offline. Showing the last loaded stores.'
              : 'You’re offline. Reconnect to load stores.'
          }
        />
      )}
      {rows.length > 0 &&
        !offline &&
        leaderboard.isRefetching &&
        !refreshing && (
          <AppText
            variant="caption"
            tone="textSecondary"
            accessibilityLiveRegion="polite"
          >
            Updating stores…
          </AppText>
        )}
      {rows.length > 0 &&
        !offline &&
        leaderboard.isRefetchError &&
        !leaderboard.isFetchNextPageError && (
          <AppCard>
            <ErrorState
              title="Could not refresh stores"
              description="Showing the last loaded results."
              onRetry={refresh}
            />
          </AppCard>
        )}
      {rows.length > 0 &&
        !leaderboard.hasNextPage &&
        !repeatedCursor &&
        rows.every(row => row.humanScans === 0) && (
          <View style={styles.section}>
            <AppText tone="textSecondary">
              {selectedChannel === 'all'
                ? 'No scans in this selection.'
                : 'No scans for the selected channel.'}
            </AppText>
            {canReset && (
              <AppButton
                label="Reset filters"
                variant="ghost"
                onPress={reset}
              />
            )}
          </View>
        )}
    </View>
  );

  let empty = null;
  if (isDebouncing) {
    empty = <LoadingState label="Searching stores" />;
  } else if (!offline && leaderboard.isPending && request) {
    empty = (
      <View style={styles.section}>
        <SkeletonCard label="Loading stores" />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  } else if (!offline && leaderboard.isError) {
    empty = (
      <AppCard>
        <ErrorState
          title="Could not load stores"
          description={analyticsErrorMessage(leaderboard.error, 'leaderboard')}
          onRetry={refresh}
        />
      </AppCard>
    );
  } else if (!offline && leaderboard.isSuccess) {
    empty = (
      <AppCard>
        <EmptyState
          title={search ? 'No matching stores' : 'No stores available'}
          icon={Store}
          description={
            search
              ? 'Try a different store name or city.'
              : 'There are no stores in this leaderboard selection.'
          }
          action={
            search
              ? { label: 'Clear search', onPress: () => setSearch('') }
              : canReset
              ? { label: 'Reset filters', onPress: reset }
              : undefined
          }
        />
      </AppCard>
    );
  }

  let footer = null;
  if (!offline && leaderboard.isFetchingNextPage) {
    footer = <LoadingState label="Loading more stores" />;
  } else if (!offline && (leaderboard.isFetchNextPageError || repeatedCursor)) {
    const reload = invalidCursor || repeatedCursor;
    footer = (
      <View style={styles.section}>
        <AppText tone="textSecondary">Could not load more stores.</AppText>
        <AppButton
          label={reload ? 'Reload leaderboard' : 'Retry loading more'}
          variant="outline"
          onPress={reload ? refresh : () => loadMore(true)}
        />
      </View>
    );
  } else if (!offline && leaderboard.hasNextPage) {
    footer = (
      <AppButton
        label="Load more stores"
        variant="ghost"
        onPress={() => loadMore()}
      />
    );
  }

  return (
    <ScreenContainer padded={false} edges={['left', 'right']}>
      <FlatList
        accessibilityLabel="Stores leaderboard"
        contentContainerStyle={styles.list}
        data={rows}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={filterHeader}
        ListEmptyComponent={empty ?? undefined}
        ListFooterComponent={footer ?? undefined}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
        onEndReached={() => loadMore()}
        onEndReachedThreshold={0.35}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.sm },
  section: { gap: spacing.sm },
});
