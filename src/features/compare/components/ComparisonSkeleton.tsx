import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Skeleton } from '@/components/feedback/Skeleton';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { AppCard } from '@/components/ui/AppCard';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { spacing } from '@/theme';

export function ComparisonSkeleton() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading store comparison"
      accessibilityState={{ busy: true }}
      style={styles.content}
    >
      <TwoColumnGrid>
        <SkeletonCard label="Loading store selection" />
        <SkeletonCard label="Loading store selection" />
        <SkeletonCard label="Loading comparison metrics" />
        <SkeletonCard label="Loading comparison metrics" />
      </TwoColumnGrid>
      <AppCard>
        <Skeleton height={140} />
      </AppCard>
      <AppCard style={styles.card}>
        <Skeleton width="55%" height={14} />
        <Skeleton height={12} />
        <Skeleton height={12} />
        <Skeleton height={12} />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  card: { gap: spacing.sm },
});
