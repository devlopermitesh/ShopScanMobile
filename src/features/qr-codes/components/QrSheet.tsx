import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Download } from 'lucide-react-native';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { FilterChip } from '@/components/ui/FilterChip';
import { AppText } from '@/components/ui/AppText';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { spacing } from '@/theme';
import type { QrActions } from '../hooks/useQrActions';
import type { QrFormat, QrRecord } from '../schemas/qr-codes.schema';
import { qrSafeWebUrl } from '../utils/qr-assets';
import { QrImage } from './QrImage';
import { QrStatus } from './QrRecordCard';

type Props = {
  record: QrRecord | undefined;
  mode: 'preview' | 'download';
  actions: QrActions;
  onDismiss: () => void;
  onShowFormats: () => void;
  onOpenStore?: () => void;
};

const snapPoints = ['85%'];

export function QrSheet({
  record,
  mode,
  actions,
  onDismiss,
  onShowFormats,
  onOpenStore,
}: Props) {
  const { width } = useWindowDimensions();
  const [format, setFormat] = useState<QrFormat>('png');
  const recordId = record?.id;
  useEffect(() => setFormat('png'), [recordId]);
  const formats = mode === 'download';
  const short = record && qrSafeWebUrl(record.shortUrl);
  const destination = record && qrSafeWebUrl(record.destinationUrl);
  const saving = !!actions.savingQr && actions.savingQr === recordId;

  return (
    <AppBottomSheet
      open={!!record}
      title={formats ? 'Download QR code' : 'QR code preview'}
      onDismiss={onDismiss}
      snapPoints={snapPoints}
    >
      {record && (
        <>
          <View style={styles.identity}>
            <AppText variant="sectionTitle" align="center">
              {record.storeName}
            </AppText>
            <AppText tone="textSecondary" align="center">
              {record.channelName}
            </AppText>
            <QrStatus record={record} />
            {!record.storeActive && <StatusBadge label="Inactive store" />}
            {record.isDemoDestination && (
              <StatusBadge label="Demo destination" />
            )}
          </View>
          {formats ? (
            <>
              <View style={styles.formats}>
                <FilterChip
                  label="PNG image"
                  selected={format === 'png'}
                  onPress={() => setFormat('png')}
                />
                <FilterChip
                  label="SVG vector"
                  selected={format === 'svg'}
                  onPress={() => setFormat('svg')}
                />
              </View>
              <AppText tone="textSecondary" variant="bodySmall">
                {actions.online
                  ? 'Saves to Downloads · StoreScan.'
                  : 'Connect to the internet to download a QR code.'}
              </AppText>
              <AppButton
                label={`Download ${format.toUpperCase()}`}
                leadingIcon={Download}
                disabled={
                  !short ||
                  !actions.online ||
                  !actions.canExport ||
                  (!!actions.savingQr && !saving)
                }
                loading={saving}
                onPress={async () => {
                  if (await actions.save(record, format)) onDismiss();
                }}
              />
              {saving && (
                <AppButton
                  label="Cancel download"
                  variant="ghost"
                  onPress={actions.cancel}
                />
              )}
            </>
          ) : (
            <>
              <View style={styles.identity}>
                <QrImage
                  record={record}
                  large
                  size={Math.max(88, Math.min(224, width - spacing.xl * 2))}
                />
              </View>
              <AppText variant="label">Short link</AppText>
              <AppText
                variant="bodySmall"
                numberOfLines={2}
                ellipsizeMode="middle"
              >
                {short ?? 'Short link unavailable'}
              </AppText>
              {short && actions.canCopy && (
                <AppButton
                  label="Copy short link"
                  variant="outline"
                  onPress={() => actions.copy('short', short)}
                />
              )}
              {destination && actions.canCopy && (
                <AppButton
                  label="Copy destination"
                  variant="outline"
                  onPress={() => actions.copy('destination', destination)}
                />
              )}
              {short && (
                <AppButton
                  label="Share link"
                  variant="outline"
                  onPress={() => actions.share(short)}
                />
              )}
              {short && actions.canExport && (
                <AppButton
                  label="Download QR code"
                  leadingIcon={Download}
                  onPress={onShowFormats}
                />
              )}
              {onOpenStore && (
                <AppButton
                  label="View store analytics"
                  variant="ghost"
                  onPress={onOpenStore}
                />
              )}
            </>
          )}
        </>
      )}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: spacing.xs },
  formats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
