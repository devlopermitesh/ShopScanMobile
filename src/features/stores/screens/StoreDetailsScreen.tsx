import React, { useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GitCompare, Store } from 'lucide-react-native';
import { AnalyticsFilterControls } from '@/features/analytics/components/AnalyticsFilters';
import { analyticsDateParams } from '@/features/analytics/api/analytics-params';
import {
  analyticsDateRangeSchema,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import {
  addCalendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import { channelPresentation } from '@/features/channels/channel-presentation';
import { CompareStorePicker } from '@/features/compare/components/CompareStorePicker';
import type { CompareStoreRow } from '@/features/compare/schemas/compare.schema';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import type {
  DetailStackParamList,
  LinksStackParamList,
  OverviewStackParamList,
  StoresStackParamList,
} from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { StoreDetailsMetrics } from '../components/details/StoreDetailsMetrics';
import { StoreDistributions } from '../components/details/StoreDistributions';
import { StoreScanTrendSection } from '../components/details/StoreScanTrendSection';
import { defaultStoreFilters, useStoreDetails } from '../hooks/useStoreDetails';
import { storeChartData } from '../utils/store-details.mapper';

type Route = typeof ROUTES.StoreDetails;
type Props =
  | NativeStackScreenProps<OverviewStackParamList, Route>
  | NativeStackScreenProps<StoresStackParamList, Route>
  | NativeStackScreenProps<LinksStackParamList, Route>;

export function StoreDetailsScreen({ route, navigation }: Props) {
  const storeId =
    typeof route.params?.storeId === 'string' ? route.params.storeId : '';
  const stack =
    navigation as unknown as NativeStackNavigationProp<DetailStackParamList>;
  return (
    <StoreDetailsContent
      key={storeId}
      storeId={storeId}
      initialFilters={route.params?.initialFilters}
      onBack={stack.goBack}
      onOpenChannel={(channel, filters) => {
        const { routes, index } = stack.getState();
        const previous = routes[index - 1];
        const params = previous?.params;
        const inherited = analyticsDateRangeSchema.safeParse(
          route.params?.initialFilters,
        );
        if (
          previous?.name === ROUTES.ChannelDetails &&
          params &&
          'channel' in params &&
          params.channel === channel &&
          inherited.success &&
          analyticsDateParams(inherited.data).toString() ===
            analyticsDateParams(filters).toString()
        ) {
          stack.goBack();
          return;
        }
        stack.push(ROUTES.ChannelDetails, {
          channel,
          initialFilters: filters,
        });
      }}
      onCompare={(rightStoreId, filters) =>
        stack.push(ROUTES.StoreComparison, {
          leftStoreId: storeId,
          rightStoreId,
          initialFilters: filters,
        })
      }
    />
  );
}

type ContentProps = {
  storeId: string;
  initialFilters?: AnalyticsFilters;
  onBack: () => void;
  onOpenChannel: (channel: string, filters: AnalyticsFilters) => void;
  onCompare: (rightStoreId: string, filters: AnalyticsFilters) => void;
};

function StoreDetailsContent({
  storeId,
  initialFilters,
  onBack,
  onOpenChannel,
  onCompare,
}: ContentProps) {
  const {
    theme: { colors },
  } = useAppTheme();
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
    missingStore,
  } = useStoreDetails(storeId, initialFilters);
  const [refreshing, setRefreshing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const refreshInProgress = useRef(false);
  const offline = !online || query.fetchStatus === 'paused';
  const data = !access || missingStore || denial ? undefined : query.data;
  const metadata = useMemo(
    () =>
      (channelDenied ? [] : channels.data ?? []).map(channel =>
        channelPresentation(channel, colors.textMuted),
      ),
    [channelDenied, channels.data, colors.textMuted],
  );
  const analytics = useMemo(
    () => (data ? storeChartData(data, metadata, colors.textMuted) : undefined),
    [data, metadata, colors.textMuted],
  );
  const activeSelection = metadata.find(item => item.id === filters.channel);
  const historicalSelection = activeSelection
    ? undefined
    : analytics?.channels.find(item => item.id === filters.channel);
  const selected = activeSelection ?? historicalSelection;
  const showReset = filters.range !== '30d' || filters.channel !== 'all';

  const refresh = async () => {
    if (
      refreshInProgress.current ||
      !access ||
      denial ||
      missingStore ||
      offline
    )
      return;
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

  const periodLabel = data
    ? [
        formatCalendarDate(data.period.from, true),
        formatCalendarDate(addCalendarDays(data.period.to, -1), true),
      ]
        .filter((date, index, dates) => index === 0 || date !== dates[0])
        .join(' – ')
    : '';
  const subtitle = data
    ? [data.store.city, formatScans(data.totals.humanScans)]
        .filter(Boolean)
        .join(' · ')
    : undefined;
  const rank = data?.rank;

  return (
    <ScreenContainer padded={false} edges={['top', 'left', 'right']}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <AppHeader
          title={data?.store.name ?? 'Store details'}
          subtitle={subtitle}
          onBack={onBack}
          showThemeToggle
          titleAccessory={
            rank ? (
              <View
                accessible
                accessibilityLabel={`Company rank for this selection: ${formatCount(
                  rank,
                )}`}
              >
                <StatusBadge label={`#${formatCount(rank)}`} />
              </View>
            ) : undefined
          }
        />
      </View>
      <ScreenContainer
        scroll
        edges={[]}
        contentStyle={styles.content}
        refreshControl={
          access && !denial && !missingStore ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
      >
        {!access || denial ? (
          <LoadingState label="Checking workspace access" />
        ) : missingStore ? (
          <AppCard>
            <EmptyState
              icon={Store}
              title="Store unavailable"
              description="This store is unavailable. Return to the previous screen to choose another store."
              action={{ label: 'Go back', onPress: onBack }}
            />
          </AppCard>
        ) : (
          <>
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
            <StoreCompareAction
              onCompare={data ? () => setPickerOpen(true) : undefined}
            />
            {(!canReadChannels || channels.isError) && (
              <AppText variant="caption" tone="textSecondary">
                Channel filters are unavailable.
              </AppText>
            )}
            {canReadChannels && !offline && channels.isPending && (
              <Skeleton height={12} width="45%" />
            )}
            {offline && (
              <OfflineBanner
                message={
                  data
                    ? 'You’re offline. Showing the last loaded store analytics.'
                    : 'You’re offline. Reconnect to load this store.'
                }
              />
            )}
            {!offline && query.isError && (
              <AppCard>
                <ErrorState
                  title={
                    data
                      ? 'Could not refresh store analytics'
                      : 'Could not load store analytics'
                  }
                  description={
                    data
                      ? 'Showing the last loaded results.'
                      : analyticsErrorMessage(query.error, 'store analytics')
                  }
                  onRetry={refresh}
                />
              </AppCard>
            )}
            {!offline && query.isPending && <StoreDetailsSkeleton />}
            {data && analytics && (
              <>
                {!data.store.isActive && <StatusBadge label="Inactive store" />}
                {filters.channel !== 'all' && selected && (
                  <AppText variant="caption" tone="textSecondary">
                    Channel: {selected.label}
                  </AppText>
                )}
                {data.totals.humanScans === 0 && (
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
                              onPress: () => setFilters(defaultStoreFilters),
                            }
                          : undefined
                      }
                    />
                  </AppCard>
                )}
                <StoreDetailsMetrics
                  data={data}
                  channels={analytics.channels}
                  trends={analytics.trends}
                  filtered={filters.channel !== 'all'}
                  onChannelPress={channel => onOpenChannel(channel, filters)}
                />
                <StoreScanTrendSection
                  calendar={analytics.calendar}
                  multiSeries={analytics.multiSeries}
                  daily={analytics.daily}
                  periodLabel={periodLabel}
                />
                <StoreDistributions
                  channels={analytics.channels}
                  byHour={data.byHour}
                  deviceSplit={data.deviceSplit}
                  timezone={data.period.timezone}
                />
              </>
            )}
          </>
        )}
      </ScreenContainer>
      <CompareStorePicker
        open={pickerOpen && !!data}
        onDismiss={() => setPickerOpen(false)}
        comparingName={data?.store.name}
        unavailable={data ? { [data.store.id]: 'Current store' } : {}}
        onSelect={(store: CompareStoreRow) => {
          setPickerOpen(false);
          onCompare(store.id, filters);
        }}
      />
    </ScreenContainer>
  );
}

export function StoreCompareAction({ onCompare }: { onCompare?: () => void }) {
  return (
    <AppButton
      label={
        onCompare
          ? 'Compare with another store'
          : 'Store comparison unavailable'
      }
      leadingIcon={GitCompare}
      onPress={onCompare}
      disabled={!onCompare}
    />
  );
}

function StoreDetailsSkeleton() {
  return (
    <View
      accessibilityLabel="Loading store analytics"
      accessibilityRole="progressbar"
      accessible
      accessibilityState={{ busy: true }}
      style={styles.content}
    >
      <TwoColumnGrid>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </TwoColumnGrid>
      <AppCard>
        <Skeleton height={180} />
      </AppCard>
      <SkeletonCard />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: { gap: spacing.md },
});
