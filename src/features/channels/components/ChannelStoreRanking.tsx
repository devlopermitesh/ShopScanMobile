import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GrowthIndicator } from '@/components/analytics/GrowthIndicator';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';
import type { ChannelStoreRowView } from '../utils/channel-analytics.mapper';

type Props = {
  stores: readonly ChannelStoreRowView[];
  max: number;
  color?: string;
  onOpenStore: (storeId: string) => void;
};

export function ChannelStoreRanking({
  stores,
  max,
  color,
  onOpenStore,
}: Props) {
  if (!stores.length) {
    return null;
  }
  return (
    <AppCard style={styles.card}>
      <SectionHeader
        title="Store performance"
        subtitle={`${formatCount(stores.length)} stores`}
      />
      {stores.map(store => (
        <AppCard
          key={store.storeId}
          style={styles.store}
          onPress={() => onOpenStore(store.storeId)}
          accessibilityHint="Opens store analytics"
          accessibilityLabel={`Rank ${store.rank}, ${
            store.storeName
          }, ${formatScans(store.humanScans)}`}
        >
          <View style={styles.row}>
            <AppText tone="textSecondary">{store.rank}.</AppText>
            <View style={styles.name}>
              <AppText variant="label">{store.storeName}</AppText>
              {!!store.city && (
                <AppText variant="caption" tone="textSecondary">
                  {store.city}
                </AppText>
              )}
            </View>
            <AppText variant="label">{formatCount(store.humanScans)}</AppText>
          </View>
          <ProgressBar
            value={store.humanScans}
            max={max}
            color={color}
            label={`${store.storeName} relative scan volume`}
          />
          <View style={styles.footer}>
            {!store.isActive && (
              <AppText variant="caption" tone="textSecondary">
                Inactive store
              </AppText>
            )}
            <GrowthIndicator {...store.growth} />
          </View>
        </AppCard>
      ))}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  store: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  name: { flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
