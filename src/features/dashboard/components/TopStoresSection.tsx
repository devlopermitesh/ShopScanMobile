import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { spacing } from '@/theme';
import type { Overview } from '../schemas/overview.schema';
import { formatCount, formatScans } from '../utils/overview-presentation';

export function TopStoresSection({
  stores,
  onViewAll,
  onOpenStore,
}: {
  stores: Overview['topStores'];
  onViewAll: () => void;
  onOpenStore: (storeId: string) => void;
}) {
  const max = stores.reduce(
    (highest, store) => Math.max(highest, store.humanScans),
    0,
  );

  return (
    <AppCard style={styles.card}>
      <SectionHeader
        title="Top performing stores"
        action={
          <AppButton
            label="View all"
            accessibilityLabel="View all stores"
            variant="ghost"
            onPress={onViewAll}
          />
        }
      />
      {max === 0 ? (
        <AppText tone="textSecondary">
          No stores recorded scans in this period.
        </AppText>
      ) : (
        stores.map((store, index) => (
          <AppCard
            key={store.storeId}
            style={styles.store}
            onPress={() => onOpenStore(store.storeId)}
            accessibilityHint="Opens store analytics"
            accessibilityLabel={`Rank ${index + 1}, ${
              store.storeName
            }, ${formatScans(store.humanScans)}`}
          >
            <View style={styles.row}>
              <AppText tone="textSecondary">{index + 1}.</AppText>
              <AppText variant="label" style={styles.name}>
                {store.storeName}
              </AppText>
              <AppText variant="label">{formatCount(store.humanScans)}</AppText>
            </View>
            <ProgressBar
              max={max}
              value={store.humanScans}
              label={`${store.storeName} relative scan volume`}
            />
          </AppCard>
        ))
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  store: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  name: { flex: 1 },
});
