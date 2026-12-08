import React, { useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScanLine } from 'lucide-react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type {
  MainTabParamList,
  OverviewStackParamList,
} from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { useFiltersStore } from '@/store/filters.store';
import { spacing } from '@/theme';
import { ChannelBreakdownSection } from '../components/ChannelBreakdownSection';
import { DailyScansSection } from '../components/DailyScansSection';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import { AnalyticsFilters } from '@/features/analytics/components/AnalyticsFilters';
import { OverviewMetrics } from '../components/OverviewMetrics';
import { OverviewSkeleton } from '../components/OverviewSkeleton';
import { TopStoresSection } from '../components/TopStoresSection';
import { useOverview } from '../hooks/useOverview';
import { channelSlices } from '../utils/overview-presentation';

type Props = NativeStackScreenProps<
  OverviewStackParamList,
  typeof ROUTES.OverviewHome
>;

export function OverviewScreen({ navigation }: Props) {
  const {
    theme: { colors },
  } = useAppTheme();
  const {
    access,
    channels,
    canReadChannels,
    channelDenied,
    online,
    overview,
    request,
    denial,
    selectedChannel,
  } = useOverview();
  const reset = useFiltersStore(state => state.resetAnalyticsFilters);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);
  const data = overview.data;
  const metadata = useMemo(
    () =>
      (channelDenied ? [] : channels.data ?? []).map(item =>
        channelPresentation(item, colors.textMuted),
      ),
    [channelDenied, channels.data, colors.textMuted],
  );
  const slices = useMemo(
    () =>
      data ? channelSlices(data.channelSplit, metadata, colors.textMuted) : [],
    [data, metadata, colors.textMuted],
  );
  const activeChannel = metadata.find(
    channel => channel.id === selectedChannel,
  );
  const canReset = request?.range !== '30d' || selectedChannel !== 'all';
  const onViewAll = () =>
    navigation
      .getParent<BottomTabNavigationProp<MainTabParamList>>()
      ?.navigate(ROUTES.Stores);
  const onOpenChannel = (channel: string) =>
    navigation.push(ROUTES.ChannelDetails, {
      channel,
      initialFilters: request ?? undefined,
    });
  const topChannelId = data?.topChannel?.channel;

  const refresh = async () => {
    if (!online || !request || !access || refreshInProgress.current) {
      return;
    }
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      await Promise.allSettled([
        overview.refetch({ cancelRefetch: false }),
        ...(canReadChannels
          ? [channels.refetch({ cancelRefetch: false })]
          : []),
      ]);
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  };

  if (!access || denial) {
    return (
      <ScreenContainer edges={['left', 'right']}>
        <LoadingState label="Checking workspace access" />
      </ScreenContainer>
    );
  }

  const offline = !online || overview.fetchStatus === 'paused';
  const metadataUnavailable = !canReadChannels || channels.isError;
  const noScans = data?.totals.humanScans === 0;

  return (
    <ScreenContainer
      scroll
      edges={['left', 'right']}
      contentStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          colors={[colors.primary]}
          tintColor={colors.primary}
          progressBackgroundColor={colors.surface}
        />
      }
    >
      <AnalyticsFilters
        timezone={access.workspace.timezone}
        channels={metadata}
        selectedChannel={selectedChannel}
      />
      {!offline && canReadChannels && channels.isPending && (
        <Skeleton height={12} width="45%" />
      )}
      {metadataUnavailable && (
        <AppText variant="caption" tone="textSecondary">
          Channel filters are unavailable.
        </AppText>
      )}
      {channels.isSuccess && !metadata.length && (
        <AppText variant="caption" tone="textSecondary">
          No active channels are available.
        </AppText>
      )}
      {offline && (
        <OfflineBanner
          message={
            data
              ? 'You’re offline. Showing the last loaded results.'
              : 'You’re offline. Reconnect to load this selection.'
          }
        />
      )}
      {overview.isError && !offline && (
        <AppCard>
          <ErrorState
            title={
              data ? 'Could not refresh overview' : 'Could not load overview'
            }
            description={
              data
                ? 'Showing the last loaded results.'
                : analyticsErrorMessage(overview.error, 'overview')
            }
            onRetry={refresh}
          />
        </AppCard>
      )}
      {!offline && overview.isPending && <OverviewSkeleton />}
      {data && (
        <>
          {noScans && (
            <AppCard>
              <EmptyState
                icon={ScanLine}
                title="No scans recorded for this range"
                description={
                  activeChannel
                    ? `No ${activeChannel.label} scans were recorded. Try another channel or date range.`
                    : 'Try a wider date range to see your store scans.'
                }
                action={
                  canReset
                    ? { label: 'Reset filters', onPress: reset }
                    : undefined
                }
              />
            </AppCard>
          )}
          <OverviewMetrics
            data={data}
            channels={metadata}
            onChannelPress={
              topChannelId ? () => onOpenChannel(topChannelId) : undefined
            }
          />
          <DailyScansSection data={data} />
          <ChannelBreakdownSection
            slices={slices}
            selectedChannel={selectedChannel}
            onSlicePress={id => onOpenChannel(id)}
          />
          <TopStoresSection
            stores={data.topStores}
            onViewAll={onViewAll}
            onOpenStore={storeId =>
              navigation.push(ROUTES.StoreDetails, {
                storeId,
                initialFilters: request ?? undefined,
              })
            }
          />
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.md } });
