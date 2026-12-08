import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/components/feedback/Skeleton';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { AppCard } from '@/components/ui/AppCard';
import { spacing } from '@/theme';

export function OverviewSkeleton() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading overview analytics"
      accessibilityState={{ busy: true }}
      style={{ gap: spacing.md }}
    >
      <TwoColumnGrid>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </TwoColumnGrid>
      <AppCard>
        <Skeleton height={216} />
      </AppCard>
      <AppCard>
        <Skeleton height={160} />
      </AppCard>
      <SkeletonCard />
    </View>
  );
}
