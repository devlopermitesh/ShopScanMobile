import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react-native';
import { ChannelFilter } from '@/components/analytics/ChannelFilter';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { AnalyticsDateControls } from '@/features/analytics/components/AnalyticsFilters';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsEnvironment } from '@/features/analytics/hooks/useAnalyticsFilters';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import { channelPresentation } from '@/features/channels/channel-presentation';
import { useReportExport } from '@/features/reports/hooks/useReportExport';
import { useAppTheme } from '@/providers/ThemeProvider';

export function ReportExportForm({ onDismiss }: { onDismiss: () => void }) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [filters, setFilters] = useState<AnalyticsFilters>({
    range: '30d',
    channel: 'all',
  });
  const [editing, setEditing] = useState(false);
  const { access, channels, selectedChannel, channelDenied, online } =
    useAnalyticsEnvironment(filters.channel);
  const denial = useAnalyticsDenial(access, null, channels.error);
  const { save, cancel, running, message } = useReportExport(online && !denial);
  const options = useMemo(
    () =>
      (channelDenied ? [] : channels.data ?? []).map(item =>
        channelPresentation(item, colors.textMuted),
      ),
    [channels.data, channelDenied, colors.textMuted],
  );

  useEffect(() => {
    if (filters.channel !== selectedChannel) {
      setFilters(current =>
        current.channel === filters.channel
          ? { ...current, channel: selectedChannel }
          : current,
      );
    }
  }, [filters.channel, selectedChannel]);

  if (!access || denial) return null;
  return (
    <>
      <AppText variant="bodySmall" tone="textSecondary">
        Download store and channel scan totals as a CSV report.
      </AppText>
      <AppText variant="label">Report period</AppText>
      <AnalyticsDateControls
        timezone={access.workspace.timezone}
        range={filters.range}
        committed={filters.range === 'custom' ? filters : null}
        onPreset={range => setFilters({ range, channel: selectedChannel })}
        onCustom={dates =>
          setFilters({ range: 'custom', channel: selectedChannel, ...dates })
        }
        onEditingChange={setEditing}
        inlineCustom
        disabled={running}
      />
      <AppText variant="label">Channel</AppText>
      <ChannelFilter
        channels={options}
        value={selectedChannel === 'all' ? null : selectedChannel}
        onChange={channel =>
          setFilters(current => ({ ...current, channel: channel ?? 'all' }))
        }
        disabled={running}
      />
      {channels.isError && (
        <AppText variant="caption" tone="textSecondary">
          Channel choices are unavailable. You can export across all channels.
        </AppText>
      )}
      {!online && (
        <AppText variant="bodySmall" tone="textSecondary">
          Reconnect to export a report.
        </AppText>
      )}
      {!!message && (
        <AppText tone="danger" variant="bodySmall" accessibilityRole="alert">
          {message}
        </AppText>
      )}
      <AppButton
        label="Export CSV"
        leadingIcon={Download}
        loading={running}
        disabled={!online || editing}
        onPress={async () => {
          if (await save({ ...filters, channel: selectedChannel })) onDismiss();
        }}
      />
      {running && (
        <AppButton label="Cancel export" variant="ghost" onPress={cancel} />
      )}
    </>
  );
}
