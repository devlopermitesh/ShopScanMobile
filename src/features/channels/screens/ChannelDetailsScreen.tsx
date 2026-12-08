import React, { useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Info, ScanLine } from 'lucide-react-native';
import { ChannelFilter } from '@/components/analytics/ChannelFilter';
import { InsightCard } from '@/components/analytics/InsightCard';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { AppCard } from '@/components/ui/AppCard';
import { AnalyticsDateControls } from '@/features/analytics/components/AnalyticsFilters';
import type {
  AnalyticsDateRange,
  AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import { formatScans } from '@/features/analytics/utils/analytics-format';
import {
  addCalendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import type {
  DetailStackParamList,
  LinksStackParamList,
  OverviewStackParamList,
  StoresStackParamList,
} from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { channelPresentation } from '../channel-presentation';
import { ChannelDetailsMetrics } from '../components/ChannelDetailsMetrics';
import { ChannelHighlights } from '../components/ChannelHighlights';
import { ChannelStoreRanking } from '../components/ChannelStoreRanking';
import { ChannelSummaryCard } from '../components/ChannelSummaryCard';
import { ChannelTrendSection } from '../components/ChannelTrendSection';
import { useChannelDetails } from '../hooks/useChannelDetails';
import {
  channelAnalyticsView,
  channelStoreShare,
} from '../utils/channel-analytics.mapper';

type Route = typeof ROUTES.ChannelDetails;
type Props =
  | NativeStackScreenProps<OverviewStackParamList, Route>
  | NativeStackScreenProps<StoresStackParamList, Route>
  | NativeStackScreenProps<LinksStackParamList, Route>;

export function ChannelDetailsScreen({ route, navigation }: Props) {
  const channel =
    typeof route.params?.channel === 'string' ? route.params.channel : '';
  const stack =
    navigation as unknown as NativeStackNavigationProp<DetailStackParamList>;
  return (
    <ChannelDetailsContent
      key={channel}
      channel={channel}
      initialFilters={route.params?.initialFilters}
      onBack={stack.goBack}
      onSwitchChannel={(key, range) =>
        stack.setParams({
          channel: key,
          initialFilters: { ...range, channel: key },
        })
      }
      onOpenStore={(storeId, range) =>
        stack.push(ROUTES.StoreDetails, {
          storeId,
          initialFilters: { ...range, channel },
        })
      }
    />
  );
}

type ContentProps = {
  channel: string;
  initialFilters?: AnalyticsFilters;
  onBack: () => void;
  onSwitchChannel: (channel: string, range: AnalyticsDateRange) => void;
  onOpenStore: (storeId: string, range: AnalyticsDateRange) => void;
};

function ChannelDetailsContent({
  channel,
  initialFilters,
  onBack,
  onSwitchChannel,
  onOpenStore,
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
    range,
    setRange,
    query,
    denial,
    missingChannel,
  } = useChannelDetails(channel, initialFilters);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);
  const offline = !online || query.fetchStatus === 'paused';
  const data = !access || denial || missingChannel ? undefined : query.data;
  const view = useMemo(
    () =>
      data
        ? channelAnalyticsView(
            data,
            channelDenied ? [] : channels.data ?? [],
            colors.textMuted,
          )
        : undefined,
    [data, channelDenied, channels.data, colors.textMuted],
  );
  const options = useMemo(() => {
    const active = (channelDenied ? [] : channels.data ?? []).map(item =>
      channelPresentation(item, colors.textMuted),
    );
    return view && !active.some(item => item.id === channel)
      ? [view.descriptor, ...active]
      : active;
  }, [channelDenied, channels.data, channel, view, colors.textMuted]);
  const onChooseChannel = (key: string | null) => {
    if (key && key !== channel) onSwitchChannel(key, range);
  };
  const insight = data && channelStoreShare(data);
  const onDrillDown = (storeId: string) => onOpenStore(storeId, range);

  const refresh = async () => {
    if (
      refreshInProgress.current ||
      !access ||
      denial ||
      missingChannel ||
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
    ? [periodLabel, formatScans(data.totals.humanScans)]
        .filter(Boolean)
        .join(' · ')
    : undefined;
  const noScans = data?.totals.humanScans === 0;

  return (
    <ScreenContainer padded={false} edges={['top', 'left', 'right']}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <AppHeader
          title={view?.descriptor.label ?? 'Channel details'}
          subtitle={subtitle}
          onBack={onBack}
          showThemeToggle
        />
      </View>
      <ScreenContainer
        scroll
        edges={[]}
        contentStyle={styles.content}
        refreshControl={
          access && !denial && !missingChannel ? (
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
        ) : missingChannel ? (
          <AppCard>
            <EmptyState
              icon={Info}
              title="Channel unavailable"
              description="This channel is unavailable. Return to the previous screen to choose another channel."
              action={{ label: 'Go back', onPress: onBack }}
            />
          </AppCard>
        ) : (
          <>
            {options.length > 1 && (
              <ChannelFilter
                channels={options}
                showAll={false}
                value={channel}
                onChange={onChooseChannel}
              />
            )}
            <AnalyticsDateControls
              timezone={access.workspace.timezone}
              range={range.range}
              committed={
                range.range === 'custom'
                  ? { from: range.from, to: range.to }
                  : null
              }
              onPreset={value => setRange({ range: value })}
              onCustom={dates => setRange({ range: 'custom', ...dates })}
            />
            {offline && (
              <OfflineBanner
                message={
                  data
                    ? 'You’re offline. Showing the last loaded channel analytics.'
                    : 'You’re offline. Reconnect to load this channel.'
                }
              />
            )}
            {!offline && query.isError && (
              <AppCard>
                <ErrorState
                  title={
                    data
                      ? 'Could not refresh channel analytics'
                      : 'Could not load channel analytics'
                  }
                  description={
                    data
                      ? 'Showing the last loaded results.'
                      : analyticsErrorMessage(query.error, 'channel analytics')
                  }
                  onRetry={refresh}
                />
              </AppCard>
            )}
            {!offline && query.isPending && <ChannelDetailsSkeleton />}
            {data && view && (
              <>
                <ChannelSummaryCard
                  data={data}
                  view={view}
                  periodLabel={periodLabel}
                />
                <ChannelDetailsMetrics
                  data={data}
                  storeCount={data.stores.length}
                />
                {noScans ? (
                  <AppCard>
                    <EmptyState
                      icon={ScanLine}
                      title="No scans in this period"
                      description="Try a wider date range to see this channel's scans."
                      action={
                        range.range !== '30d'
                          ? {
                              label: 'Reset date range',
                              onPress: () => setRange({ range: '30d' }),
                            }
                          : undefined
                      }
                    />
                  </AppCard>
                ) : null}
                {insight && (
                  <InsightCard title="Channel insight" description={insight} />
                )}
                <ChannelHighlights data={data} onOpenStore={onDrillDown} />
                <ChannelStoreRanking
                  stores={view.stores}
                  max={view.max || 1}
                  color={view.descriptor.color}
                  onOpenStore={onDrillDown}
                />
                <ChannelTrendSection
                  daily={view.daily}
                  periodLabel={periodLabel}
                  totalScans={data.totals.humanScans}
                  color={view.descriptor.color}
                />
              </>
            )}
          </>
        )}
      </ScreenContainer>
    </ScreenContainer>
  );
}

function ChannelDetailsSkeleton() {
  return (
    <View
      accessibilityLabel="Loading channel analytics"
      accessibilityRole="progressbar"
      accessible
      accessibilityState={{ busy: true }}
      style={styles.content}
    >
      <Skeleton height={64} />
      <TwoColumnGrid>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </TwoColumnGrid>
      <AppCard>
        <Skeleton height={180} />
      </AppCard>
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
