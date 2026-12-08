import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Copy, Download } from 'lucide-react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { channelPresentation } from '@/features/channels/channel-presentation';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import type { QrActions } from '../hooks/useQrActions';
import type { QrRecord } from '../schemas/qr-codes.schema';
import { qrSafeWebUrl } from '../utils/qr-assets';
import { QrImage } from './QrImage';

const qrStatus = {
  ACTIVE: { label: 'Active', tone: 'success' },
  PAUSED: { label: 'Paused', tone: 'warning' },
  ARCHIVED: { label: 'Archived', tone: 'neutral' },
} as const;

export function QrStatus({ record }: { record: QrRecord }) {
  return <StatusBadge {...qrStatus[record.status]} />;
}

export function QrRecordCard({
  record,
  actions,
  onPreview,
  onDownload,
}: {
  record: QrRecord;
  actions: QrActions;
  onPreview: () => void;
  onDownload: () => void;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  const channel = channelPresentation(
    {
      key: record.channel,
      name: record.channelName,
      icon: record.channelIcon,
      accent: record.channelAccent,
    },
    colors.textMuted,
  );
  const Icon = channel.icon;
  const short = qrSafeWebUrl(record.shortUrl);
  const destination = qrSafeWebUrl(record.destinationUrl);
  return (
    <AppCard style={styles.card}>
      <View style={styles.row}>
        <QrImage record={record} size={88} />
        <View style={styles.info}>
          <View style={styles.channel}>
            {Icon && <Icon size={16} color={channel.color} />}
            <AppText style={styles.label} variant="label">
              {channel.label}
            </AppText>
          </View>
          <QrStatus record={record} />
          <AppText variant="caption" tone="textSecondary">
            Short link
          </AppText>
          <AppText variant="bodySmall" numberOfLines={2} ellipsizeMode="middle">
            {short ?? 'Short link unavailable'}
          </AppText>
        </View>
      </View>
      <View
        style={[styles.metadata, { backgroundColor: colors.surfaceSecondary }]}
      >
        <View style={styles.info}>
          <AppText variant="caption" tone="textSecondary">
            Destination URL
          </AppText>
          <AppText variant="bodySmall" numberOfLines={2} ellipsizeMode="middle">
            {destination ?? 'Destination unavailable'}
          </AppText>
        </View>
        {record.isDemoDestination && <StatusBadge label="Demo destination" />}
      </View>
      <View style={styles.actions}>
        {short && actions.canCopy && (
          <AppButton
            variant="outline"
            label="Copy link"
            leadingIcon={Copy}
            accessibilityLabel={`Copy ${channel.label} short link for ${record.storeName}`}
            onPress={() => actions.copy('short', short)}
          />
        )}
        {short && actions.canExport && (
          <AppButton
            label="Download"
            leadingIcon={Download}
            accessibilityLabel={`Download ${channel.label} QR code for ${record.storeName}`}
            onPress={onDownload}
          />
        )}
        <AppButton
          label="View QR"
          variant="ghost"
          accessibilityLabel={`View ${channel.label} QR code for ${record.storeName}`}
          onPress={onPreview}
        />
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, marginStart: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.smd },
  info: { flex: 1, minWidth: 0, gap: spacing.xs },
  channel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { flex: 1 },
  metadata: { padding: spacing.sm, gap: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
