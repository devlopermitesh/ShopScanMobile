import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { QrCode } from 'lucide-react-native';
import { ApiError } from '@/api/client/api-error';
import { ChannelFilter } from '@/components/analytics/ChannelFilter';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { SearchInput } from '@/components/ui/SearchInput';
import { analyticsErrorMessage } from '@/features/analytics/utils/analytics-error';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import { channelPresentation } from '@/features/channels/channel-presentation';
import type { LinksStackParamList } from '@/navigation/navigation.types';
import { ROUTES } from '@/navigation/routes';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { QrRecordCard } from '../components/QrRecordCard';
import { QrSheet } from '../components/QrSheet';
import { StoreQrHeading } from '../components/StoreQrHeading';
import { useQrActions } from '../hooks/useQrActions';
import { useQrCodes } from '../hooks/useQrCodes';
import { qrListLimit, type QrRecord } from '../schemas/qr-codes.schema';
import { groupQrCodes, type StoreQrGroup } from '../utils/qr-groups';

type ListRow =
  | { kind: 'store'; group: StoreQrGroup; expanded: boolean }
  | { kind: 'qr'; record: QrRecord };

type Sheet = { id: string; mode: 'preview' | 'download' };

const rowKey = (row: ListRow) =>
  row.kind === 'qr' ? `qr:${row.record.id}` : `store:${row.group.id}`;

export function LinksScreen({
  navigation,
}: NativeStackScreenProps<LinksStackParamList, typeof ROUTES.LinksHome>) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [input, setInput] = useState('');
  const [channelId, setChannelId] = useState<string | null>(null);
  const [expansion, setExpansion] = useState<ReadonlyMap<string, boolean>>(
    () => new Map(),
  );
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);
  const {
    access,
    canReadChannels,
    channelDenied,
    channels,
    online,
    query,
    denial,
    search,
    isDebouncing,
  } = useQrCodes(input, channelId);
  const offline = !online || query.fetchStatus === 'paused';
  const listDenied =
    query.error instanceof ApiError && query.error.status === 403;
  const allowed = !!access && canReadChannels && !denial && !listDenied;
  const data = allowed && !isDebouncing ? query.data : undefined;
  const actions = useQrActions(allowed, !offline);
  const groups = useMemo(() => groupQrCodes(data ?? []), [data]);
  const rows = useMemo(
    () =>
      groups.flatMap<ListRow>((group, index) => {
        const expanded = expansion.get(group.id) ?? index === 0;
        return [
          { kind: 'store', group, expanded },
          ...(expanded
            ? group.codes.map(record => ({ kind: 'qr' as const, record }))
            : []),
        ];
      }),
    [groups, expansion],
  );
  const count = useMemo(
    () => groups.reduce((sum, group) => sum + group.codes.length, 0),
    [groups],
  );
  const renderItem = useCallback<ListRenderItem<ListRow>>(
    ({ item }) =>
      item.kind === 'store' ? (
        <StoreQrHeading
          group={item.group}
          expanded={item.expanded}
          onPress={() =>
            setExpansion(previous =>
              new Map(previous).set(item.group.id, !item.expanded),
            )
          }
        />
      ) : (
        <QrRecordCard
          record={item.record}
          actions={actions}
          onPreview={() => setSheet({ id: item.record.id, mode: 'preview' })}
          onDownload={() => setSheet({ id: item.record.id, mode: 'download' })}
        />
      ),
    [actions],
  );
  const selected = sheet && data?.find(record => record.id === sheet.id);
  const canViewStore = access?.workspace.permissions.includes('reports:read');
  const channelOptions = useMemo(() => {
    const items = (channelDenied ? [] : channels.data ?? []).map(item => ({
      ...channelPresentation(item, colors.textMuted),
      id: item.id,
    }));
    if (channelId && !items.some(item => item.id === channelId)) {
      const record = data?.find(item => item.channelId === channelId);
      items.push(
        record
          ? {
              ...channelPresentation(
                {
                  key: record.channel,
                  name: record.channelName,
                  accent: record.channelAccent,
                  icon: record.channelIcon,
                },
                colors.textMuted,
              ),
              id: channelId,
            }
          : {
              id: channelId,
              label: 'Selected channel',
              color: colors.textMuted,
              icon: undefined,
            },
      );
    }
    return items;
  }, [channelDenied, channels.data, colors.textMuted, channelId, data]);

  const dismiss = () => {
    actions.cancel();
    setSheet(null);
  };

  const refresh = async () => {
    if (refreshInProgress.current || !allowed || offline || isDebouncing)
      return;
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      await Promise.allSettled([
        query.refetch({ cancelRefetch: false }),
        channels.refetch({ cancelRefetch: false }),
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
  if (!allowed) {
    return (
      <ScreenContainer edges={['left', 'right']}>
        <AppCard>
          <EmptyState
            icon={QrCode}
            title="Links access unavailable"
            description="Ask your workspace administrator to check your QR code access."
            action={
              listDenied && canReadChannels && !offline && !isDebouncing
                ? {
                    label: 'Try again',
                    onPress: () => {
                      if (!access.signal.aborted) {
                        query.refetch({ cancelRefetch: false });
                      }
                    },
                  }
                : undefined
            }
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  const header = (
    <View style={styles.section}>
      <SearchInput
        value={input}
        onChangeText={setInput}
        maxLength={80}
        placeholder="Search by store name"
        accessibilityLabel="Search by store name"
      />
      {channelOptions.length > 0 && (
        <ChannelFilter
          channels={channelOptions}
          value={channelId}
          onChange={setChannelId}
        />
      )}
      {channels.isError && (
        <AppText variant="caption" tone="textSecondary">
          Some channel filters are unavailable.
        </AppText>
      )}
      {channels.isLoading && !offline && (
        <LoadingState label="Loading channel filters" />
      )}
      {offline && (
        <OfflineBanner
          message={
            data
              ? 'You’re offline. Showing the last loaded QR codes.'
              : 'You’re offline. Reconnect to load QR codes.'
          }
        />
      )}
      {!offline && query.isError && data && (
        <AppCard>
          <ErrorState
            title="Could not refresh QR codes"
            description="Showing the last loaded QR codes."
            onRetry={refresh}
          />
        </AppCard>
      )}
      {data && count > 0 && (
        <SectionHeader
          title="QR codes by store"
          subtitle={
            data.length === qrListLimit
              ? `Up to ${formatCount(
                  qrListLimit,
                )} results returned. Narrow by store name or channel.`
              : `${formatCount(count)} ${
                  count === 1 ? 'QR code' : 'QR codes'
                } shown`
          }
        />
      )}
    </View>
  );

  let empty: React.ReactElement | undefined;
  if (isDebouncing) {
    empty = <LoadingState label="Searching QR codes" />;
  } else if (!offline && query.isPending) {
    empty = (
      <View style={styles.section}>
        <SkeletonCard label="Loading QR codes" />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  } else if (!offline && query.isError && !data) {
    empty = (
      <AppCard>
        <ErrorState
          title="Could not load QR codes"
          description={analyticsErrorMessage(query.error, 'QR codes')}
          onRetry={refresh}
        />
      </AppCard>
    );
  } else if (data && count === 0) {
    empty = (
      <AppCard>
        <EmptyState
          icon={QrCode}
          title={
            search
              ? 'No matching QR codes'
              : channelId
              ? 'No QR codes for this channel'
              : 'No QR codes available'
          }
          description={
            search
              ? 'Try a different store name or clear your filters.'
              : channelId
              ? 'Choose another channel to see more QR codes.'
              : 'QR codes configured for your stores will appear here.'
          }
          action={
            search || channelId
              ? {
                  label: 'Clear filters',
                  onPress: () => {
                    setInput('');
                    setChannelId(null);
                  },
                }
              : undefined
          }
        />
      </AppCard>
    );
  }

  return (
    <ScreenContainer padded={false} edges={['left', 'right']}>
      <FlatList
        accessibilityLabel="Links and QR codes"
        data={rows}
        keyExtractor={rowKey}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={5}
        maxToRenderPerBatch={6}
        windowSize={5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
      />
      <QrSheet
        record={selected || undefined}
        mode={sheet?.mode ?? 'preview'}
        actions={actions}
        onDismiss={dismiss}
        onShowFormats={() =>
          selected && setSheet({ id: selected.id, mode: 'download' })
        }
        onOpenStore={
          selected && canViewStore
            ? () => {
                dismiss();
                navigation.push(ROUTES.StoreDetails, {
                  storeId: selected.storeId,
                });
              }
            : undefined
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  list: { padding: spacing.md, gap: spacing.sm },
});
