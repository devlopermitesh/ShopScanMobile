import React, { memo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { useQrPreview } from '../hooks/useQrPreview';
import type { QrRecord } from '../schemas/qr-codes.schema';

function QrImageContent({
  record,
  size,
  large = false,
}: {
  record: QrRecord;
  size: number;
  large?: boolean;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { query, denial, enabled, online } = useQrPreview(
    record.id,
    record.shortUrl,
  );
  const [failedImageAt, setFailedImageAt] = useState<number>();
  const pending =
    enabled &&
    !denial &&
    online &&
    (query.isPending || query.isFetching) &&
    !query.data;
  const unavailableWidth = large ? styles.fullWidth : { width: size };

  if (pending)
    return <Skeleton width={size} height={size} cornerRadius={radius.md} />;
  if (
    denial ||
    query.isError ||
    !query.data ||
    query.dataUpdatedAt === failedImageAt
  ) {
    return (
      <View
        style={[
          styles.unavailable,
          unavailableWidth,
          { backgroundColor: colors.surfaceSecondary },
        ]}
      >
        <AppText variant="caption" tone="textSecondary" align="center">
          QR preview unavailable
        </AppText>
        {large && enabled && online && !denial && (
          <AppButton
            label="Retry QR preview"
            variant="ghost"
            onPress={() => {
              setFailedImageAt(undefined);
              return query.refetch({ cancelRefetch: false });
            }}
          />
        )}
      </View>
    );
  }

  const png = query.data;
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          padding: Math.ceil(size * 0.09),
          borderColor: colors.controlBorder,
        },
      ]}
    >
      <Image
        source={{ uri: `data:image/png;base64,${png}` }}
        accessibilityLabel={`${record.channelName} QR code for ${record.storeName}`}
        accessible
        resizeMode="contain"
        resizeMethod="resize"
        fadeDuration={0}
        onError={() => setFailedImageAt(query.dataUpdatedAt)}
        style={styles.image}
      />
    </View>
  );
}

export const QrImage = memo(QrImageContent);

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'stretch',
  },
  image: { width: '100%', height: '100%' },
  fullWidth: { width: '100%' },
  unavailable: {
    borderRadius: radius.md,
    minHeight: 44,
    justifyContent: 'center',
    padding: spacing.xs,
  },
});
