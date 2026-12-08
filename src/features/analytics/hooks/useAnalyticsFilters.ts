import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { ApiError } from '@/api/client/api-error';
import { useChannels } from '@/features/channels/hooks/useChannels';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { useFiltersStore } from '@/store/filters.store';
import { analyticsFiltersSchema } from '../schemas/analytics-filters.schema';

const subscribeOnline = onlineManager.subscribe.bind(onlineManager);
const isOnline = () => onlineManager.isOnline();

export function useAnalyticsOnline() {
  return useSyncExternalStore(subscribeOnline, isOnline);
}

export function useAnalyticsEnvironment(channel: string) {
  const access = useVerifiedWorkspace();
  const channels = useChannels();
  const online = useAnalyticsOnline();
  const canReadChannels = Boolean(
    access?.workspace.permissions.includes('links:read'),
  );
  const channelDenied =
    !canReadChannels ||
    (channels.error instanceof ApiError && channels.error.status === 403);
  const missingChannel =
    channel !== 'all' &&
    (channelDenied ||
      (channels.data && !channels.data.some(item => item.key === channel)));
  const selectedChannel = missingChannel ? 'all' : channel;
  return {
    access,
    channels,
    canReadChannels,
    channelDenied,
    online,
    selectedChannel,
  };
}

export function useAnalyticsFilters() {
  const range = useFiltersStore(state => state.analyticsRange);
  const dates = useFiltersStore(state => state.customRange);
  const channel = useFiltersStore(state => state.selectedChannel);
  const setChannel = useFiltersStore(state => state.setSelectedChannel);
  const environment = useAnalyticsEnvironment(channel);
  const { selectedChannel } = environment;
  const request = useMemo(() => {
    const parsed = analyticsFiltersSchema.safeParse({
      range,
      channel: selectedChannel,
      ...(range === 'custom' ? dates : null),
    });
    return parsed.success ? parsed.data : null;
  }, [range, selectedChannel, dates]);

  useEffect(() => {
    if (selectedChannel !== channel) {
      setChannel('all');
    }
  }, [channel, selectedChannel, setChannel]);

  return { ...environment, request };
}
