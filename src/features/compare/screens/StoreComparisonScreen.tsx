import React, { useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Store } from 'lucide-react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { AnalyticsFilterControls } from '@/features/analytics/components/AnalyticsFilters';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import {
  addCalendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type {
  DetailStackParamList,
  LinksStackParamList,
  OverviewStackParamList,
  StoresStackParamList,
} from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { ChannelComparisonSection } from '../components/ChannelComparisonSection';
import { ComparisonInsight } from '../components/ComparisonInsight';
import { ComparisonMetrics } from '../components/ComparisonMetrics';
import { ComparisonSkeleton } from '../components/ComparisonSkeleton';
import { ComparisonStoreSelector } from '../components/ComparisonStoreSelector';
import { CompareStorePicker } from '../components/CompareStorePicker';
import {
  defaultComparisonFilters,
  useStoreComparison,
} from '../hooks/useStoreComparison';
import type { CompareStoreRow } from '../schemas/compare.schema';
import { comparisonColors, comparisonView } from '../utils/compare.mapper';

type Route = typeof ROUTES.StoreComparison;
type Props =
  | NativeStackScreenProps<OverviewStackParamList, Route>
  | NativeStackScreenProps<StoresStackParamList, Route>
  | NativeStackScreenProps<LinksStackParamList, Route>;

export function StoreComparisonScreen({ route, navigation }: Props) {
  const leftStoreId =
    typeof route.params?.leftStoreId === 'string'
      ? route.params.leftStoreId
      : '';
  const rightStoreId =
    typeof route.params?.rightStoreId === 'string'
      ? route.params.rightStoreId
      : '';
  const stack =
    navigation as unknown as NativeStackNavigationProp<DetailStackParamList>;
  return (
    <StoreComparisonContent
      key={`${leftStoreId}:${rightStoreId}`}
      leftStoreId={leftStoreId}
      rightStoreId={rightStoreId}
      initialFilters={route.params?.initialFilters}
      onBack={stack.goBack}
      onOpenStore={(storeId, filters) =>
        stack.push(ROUTES.StoreDetails, {
          storeId,
          initialFilters: filters,
        })
      }
    />
  );
}

type ContentProps = {
  leftStoreId: string;
  rightStoreId: string;
  initialFilters?: AnalyticsFilters;
  onBack: () => void;
  onOpenStore: (storeId: string, filters: AnalyticsFilters) => void;
};

function StoreComparisonContent({
  leftStoreId,
  rightStoreId,
  initialFilters,
  onBack,
  onOpenStore,
}: ContentProps) {
  const { theme } = useAppTheme();
  const [pair, setPair] = useState({
    left: leftStoreId,
    right: rightStoreId,
  });
  const [pickerSide, setPickerSide] = useState<'left' | 'right' | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);
  const {
    access,
    channels,
    canReadChannels,
    channelDenied,
    online,
    filters,
    setFilters,
    query,
    denial,
    missingPair,
  } = useStoreComparison(pair.left, pair.right, initialFilters);
  const offline = !online || query.fetchStatus === 'paused';
  const data = !access || denial || missingPair ? undefined : query.data;
  const metadata = useMemo(
    () =>
      (channelDenied ? [] : channels.data ?? []).map(channel =>
        channelPresentation(channel, theme.colors.textMuted),
      ),
    [channelDenied, channels.data, theme.colors.textMuted],
  );
  const view = useMemo(
    () =>
      data ? comparisonView(data, metadata, theme.colors.textMuted) : undefined,
    [data, metadata, theme.colors.textMuted],
  );
  const colors = comparisonColors(theme);
  const historicalSelection = metadata.some(item => item.id === filters.channel)
    ? undefined
    : view?.channels.find(item => item.id === filters.channel);
  const showReset =
    filters.range !== defaultComparisonFilters.range ||
    filters.channel !== defaultComparisonFilters.channel;
  const noScans = Boolean(
    data &&
      data.left.totals.humanScans === 0 &&
      data.right.totals.humanScans === 0,
  );
  const periodLabel = data
    ? [
        formatCalendarDate(data.period.from, true),
        formatCalendarDate(addCalendarDays(data.period.to, -1), true),
      ]
        .filter((date, index, dates) => index === 0 || date !== dates[0])
        .join(' – ')
    : '';

  const refresh = async () => {
    if (
      refreshInProgress.current ||
      !access ||
      denial ||
      missingPair ||
      offline
    ) {
      return;
    }
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      await Promise.allSettled([
        query.refetch({ cancelRefetch: false }),
        ...(canReadChannels
          ? [channels.refetch({ cancelRefetch: false })]
          : []),
      ]);
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  };

  const unavailable = useMemo(() => {
    if (pickerSide === 'left') {
      return {
        [pair.left]: 'Current store',
        [pair.right]: 'Already selected',
      };
    }
    if (pickerSide === 'right') {
      return {
        [pair.right]: 'Current store',
        [pair.left]: 'Already selected',
      };
    }
    return {};
  }, [pickerSide, pair]);

  const selectStore = (store: CompareStoreRow) => {
    if (!pickerSide) return;
    setPair(current =>
      current.left === store.id || current.right === store.id
        ? current
        : { ...current, [pickerSide]: store.id },
    );
    setPickerSide(null);
  };

  return (
    <ScreenContainer padded={false} edges={['top', 'left', 'right']}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.colors.surface,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <AppHeader
          title="Store comparison"
          subtitle={
            data
              ? `${data.left.storeName} vs ${data.right.storeName}`
              : undefined
          }
          onBack={onBack}
          showThemeToggle
        />
      </View>
      <ScreenContainer
        scroll
        edges={[]}
        contentStyle={styles.content}
        refreshControl={
          access && !denial && !missingPair ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
              progressBackgroundColor={theme.colors.surface}
            />
          ) : undefined
        }
      >
        {!access || denial ? (
          <LoadingState label="Checking workspace access" />
        ) : missingPair ? (
          <AppCard>
            <EmptyState
              icon={Store}
              title="Store comparison unavailable"
              description="This comparison is unavailable. Return to the previous screen and choose two different stores."
              action={{ label: 'Go back', onPress: onBack }}
            />
          </AppCard>
        ) : (
          <>
            {data && (
              <ComparisonStoreSelector
                leftName={data.left.storeName}
                rightName={data.right.storeName}
                leftColor={colors.left}
                rightColor={colors.right}
                onChangeLeft={() => setPickerSide('left')}
                onChangeRight={() => setPickerSide('right')}
                onSwap={() =>
                  setPair(current => ({
                    left: current.right,
                    right: current.left,
                  }))
                }
              />
            )}
            <AnalyticsFilterControls
              timezone={access.workspace.timezone}
              channels={
                historicalSelection
                  ? [...metadata, historicalSelection]
                  : metadata
              }
              range={filters.range}
              committed={filters.range === 'custom' ? filters : null}
              selectedChannel={filters.channel}
              onPreset={range =>
                setFilters({ range, channel: filters.channel })
              }
              onChannel={channel => setFilters({ ...filters, channel })}
              onCustom={dates =>
                setFilters({
                  range: 'custom',
                  channel: filters.channel,
                  ...dates,
                })
              }
            />
            {(!canReadChannels || channels.isError) && (
              <AppText variant="caption" tone="textSecondary">
                Channel filters are unavailable.
              </AppText>
            )}
            {offline && (
              <OfflineBanner
                message={
                  data
                    ? 'You’re offline. Showing the last loaded comparison.'
                    : 'You’re offline. Reconnect to load this comparison.'
                }
              />
            )}
            {!offline && query.isError && (
              <AppCard>
                <ErrorState
                  title={
                    data
                      ? 'Could not refresh store comparison'
                      : 'Could not load store comparison'
                  }
                  description={
                    data
                      ? 'Showing the last loaded results.'
                      : analyticsErrorMessage(query.error, 'store comparison')
                  }
                  onRetry={refresh}
                />
              </AppCard>
            )}
            {!offline && query.isPending && !missingPair && (
              <ComparisonSkeleton />
            )}
            {data && view && (
              <>
                <ComparisonMetrics
                  left={data.left}
                  right={data.right}
                  leftColor={colors.left}
                  rightColor={colors.right}
                  periodLabel={periodLabel}
                  onOpenLeft={() => onOpenStore(pair.left, filters)}
                  onOpenRight={() => onOpenStore(pair.right, filters)}
                />
                {noScans ? (
                  <AppCard>
                    <EmptyState
                      icon={Store}
                      title={
                        filters.channel === 'all'
                          ? 'No scans in this period'
                          : 'No scans for the selected channel'
                      }
                      description="Try another date range or channel."
                      action={
                        showReset
                          ? {
                              label: 'Reset filters',
                              onPress: () =>
                                setFilters(defaultComparisonFilters),
                            }
                          : undefined
                      }
                    />
                  </AppCard>
                ) : (
                  <>
                    <ComparisonInsight left={data.left} right={data.right} />
                  </>
                )}
                <ChannelComparisonSection
                  channels={view.channels}
                  max={view.max}
                  leftName={data.left.storeName}
                  rightName={data.right.storeName}
                  leftColor={colors.left}
                  rightColor={colors.right}
                  filtered={filters.channel !== 'all'}
                />
              </>
            )}
          </>
        )}
      </ScreenContainer>
      <CompareStorePicker
        open={pickerSide !== null && !!data}
        onDismiss={() => setPickerSide(null)}
        comparingName={
          pickerSide === 'left'
            ? data?.right.storeName
            : pickerSide === 'right'
            ? data?.left.storeName
            : undefined
        }
        unavailable={unavailable}
        onSelect={selectStore}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: { gap: spacing.md },
});
