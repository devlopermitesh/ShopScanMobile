import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GrowthIndicator } from '@/components/analytics/GrowthIndicator';
import type { ChannelOption } from '@/components/analytics/channels';
import { SegmentedBar } from '@/components/charts/SegmentedBar';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import type { StoreAnalyticsRow } from '@/features/analytics/schemas/store-analytics-row.schema';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';
import { storeChannelMix, storeGrowth } from '../utils/stores-presentation';

type Props = {
  row: StoreAnalyticsRow;
  position: number;
  channels: readonly ChannelOption[];
  onOpen: (storeId: string) => void;
};

function StoreCard({ row, position, channels, onOpen }: Props) {
  const mix = useMemo(() => storeChannelMix(row, channels), [row, channels]);
  const growth = storeGrowth(row);

  return (
    <AppCard
      style={styles.card}
      onPress={() => onOpen(row.storeId)}
      accessibilityHint="Opens store analytics"
      accessibilityLabel={[
        row.storeName,
        row.city,
        `Result position ${position}`,
        formatScans(row.humanScans),
        growth.label,
        ...mix.map(slice => `${slice.label}: ${formatScans(slice.value)}`),
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <View style={styles.row}>
        <AppText
          accessibilityLabel={`Result position ${position}`}
          tone="textSecondary"
          variant="bodySmall"
        >
          {formatCount(position)}.
        </AppText>
        <View style={styles.store}>
          <AppText variant="label">{row.storeName}</AppText>
          {row.city && (
            <AppText variant="caption" tone="textSecondary">
              {row.city}
            </AppText>
          )}
        </View>
        <View style={styles.metrics}>
          <AppText
            accessibilityLabel={formatScans(row.humanScans)}
            variant="label"
            align="right"
          >
            {formatCount(row.humanScans)}
          </AppText>
          <GrowthIndicator {...growth} />
        </View>
      </View>
      {mix.length ? (
        <SegmentedBar
          compact
          height={8}
          data={mix}
          label={`${row.storeName} channel breakdown`}
          formatValue={formatScans}
        />
      ) : (
        <AppText variant="caption" tone="textSecondary">
          Channel breakdown unavailable
        </AppText>
      )}
    </AppCard>
  );
}

export const StoreLeaderboardCard = memo(StoreCard);

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  store: { flex: 1, gap: spacing.xs },
  metrics: {
    minWidth: 58,
    maxWidth: '47%',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
});
