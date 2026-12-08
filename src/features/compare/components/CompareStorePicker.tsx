import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BottomSheetFlatList,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { Store } from 'lucide-react-native';
import { ApiError } from '@/api/client/api-error';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { SearchInput } from '@/components/ui/SearchInput';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { useCompareStorePicker } from '../hooks/useCompareStorePicker';
import type { CompareStoreRow } from '../schemas/compare.schema';
import { CompareStorePickerRow } from './CompareStorePickerRow';

export type CompareStorePickerProps = {
  open: boolean;
  onDismiss: () => void;
  comparingName?: string;
  unavailable: Readonly<Record<string, string>>;
  onSelect: (store: CompareStoreRow) => void;
};

export function CompareStorePicker({
  open,
  onDismiss,
  comparingName,
  unavailable,
  onSelect,
}: CompareStorePickerProps) {
  const { theme } = useAppTheme();
  const {
    access,
    input,
    setInput,
    search,
    isDebouncing,
    denial,
    offline,
    query,
    rows,
    reload,
  } = useCompareStorePicker(open);
  const blocked = !access || denial;
  const initialLoading = query.isLoading && !offline;
  const firstError = !offline && query.isError && rows.length === 0;
  const disabledLabel = (id: string) =>
    Object.hasOwn(unavailable, id) ? unavailable[id] : undefined;
  const repeatedCursor =
    !!query.data?.pages.at(-1)?.nextCursor && !query.hasNextPage;
  const empty =
    query.isSuccess &&
    !query.hasNextPage &&
    !repeatedCursor &&
    rows.every(store => disabledLabel(store.id));
  const invalidCursor =
    query.isFetchNextPageError &&
    query.error instanceof ApiError &&
    query.error.status === 400;

  const loadMore = (retry = false) => {
    if (
      open &&
      !blocked &&
      !offline &&
      !isDebouncing &&
      query.hasNextPage &&
      !query.isFetching &&
      (retry || !query.isFetchNextPageError)
    ) {
      return query.fetchNextPage({ cancelRefetch: false });
    }
  };

  const select = (store: CompareStoreRow) => {
    if (open && !blocked && !isDebouncing && !disabledLabel(store.id))
      onSelect(store);
  };

  const footer = () => {
    if (offline) return null;
    if (query.isFetchingNextPage) {
      return <LoadingState label="Loading more stores" />;
    }
    if (invalidCursor || repeatedCursor) {
      return (
        <AppButton label="Reload stores" variant="outline" onPress={reload} />
      );
    }
    if (query.isFetchNextPageError) {
      return (
        <AppButton
          label="Try loading more stores"
          variant="outline"
          onPress={() => loadMore(true)}
        />
      );
    }
    if (query.isError && rows.length > 0) {
      return (
        <AppButton
          label="Refresh stores"
          variant="outline"
          onPress={() => query.refetch({ cancelRefetch: false })}
        />
      );
    }
    if (!query.hasNextPage && rows.length > 0) {
      return (
        <AppText variant="caption" tone="textSecondary" align="center">
          End of list
        </AppText>
      );
    }
    return null;
  };

  return (
    <AppBottomSheet
      open={open}
      onDismiss={onDismiss}
      title="Compare with another store"
      snapPoints={pickerSnapPoints}
      scrollable={false}
      contentStyle={styles.sheet}
    >
      {blocked ? (
        <LoadingState label="Checking workspace access" />
      ) : (
        <>
          <AppText tone="textSecondary">
            {comparingName
              ? `Select a store to compare with ${comparingName}.`
              : 'Select a store to compare.'}
          </AppText>
          <SearchInput
            inputComponent={BottomSheetTextInput}
            value={input}
            onChangeText={setInput}
            placeholder="Search stores..."
            accessibilityLabel="Search stores"
            maxLength={80}
          />
          {offline && (
            <OfflineBanner
              message={
                rows.length
                  ? 'You’re offline. Showing the last loaded stores.'
                  : 'You’re offline. Reconnect to find stores.'
              }
            />
          )}
          {isDebouncing ? (
            <AppText variant="caption" tone="textSecondary">
              Searching…
            </AppText>
          ) : initialLoading ? (
            <View style={styles.skeleton} accessibilityLabel="Loading stores">
              {[0, 1, 2].map(row => (
                <View key={row} style={styles.skeletonRow}>
                  <Skeleton width={40} height={40} cornerRadius={10} />
                  <View style={styles.skeletonText}>
                    <Skeleton width="65%" height={14} />
                    <Skeleton width="40%" height={11} />
                  </View>
                </View>
              ))}
            </View>
          ) : firstError ? (
            <ErrorState
              title="Could not load stores"
              description="Check your connection and try again."
              onRetry={() => query.refetch({ cancelRefetch: false })}
            />
          ) : empty ? (
            <EmptyState
              icon={Store}
              title={
                search
                  ? 'No matching stores available to select'
                  : 'No other stores available'
              }
              description={
                search
                  ? 'Try a different store name.'
                  : 'There are no additional eligible stores to compare with this location.'
              }
              action={
                search
                  ? { label: 'Clear search', onPress: () => setInput('') }
                  : undefined
              }
            />
          ) : rows.length > 0 ? (
            <BottomSheetFlatList
              data={rows}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <CompareStorePickerRow
                  store={item}
                  disabledLabel={disabledLabel(item.id)}
                  onSelect={select}
                />
              )}
              onEndReached={() => loadMore()}
              onEndReachedThreshold={0.4}
              ListFooterComponent={footer}
              ListFooterComponentStyle={styles.footer}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={styles.list}
              style={styles.fill}
              indicatorStyle={theme.mode === 'dark' ? 'white' : 'black'}
            />
          ) : null}
        </>
      )}
    </AppBottomSheet>
  );
}

const pickerSnapPoints = ['80%', '93%'];

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  fill: { flex: 1 },
  list: { paddingBottom: spacing.sm },
  footer: { paddingVertical: spacing.sm },
  skeleton: { gap: spacing.smd },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smd,
    paddingVertical: spacing.sm,
  },
  skeletonText: { flex: 1, gap: spacing.xs },
});
