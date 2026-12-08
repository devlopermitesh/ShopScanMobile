import React from 'react';
import { StyleSheet } from 'react-native';
import { spacing } from '@/theme';
import { AppCard } from '../ui/AppCard';
import { Skeleton } from './Skeleton';

export type SkeletonCardProps = { label?: string };

export function SkeletonCard({ label = 'Loading content' }: SkeletonCardProps) {
  return (
    <AppCard
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={styles.card}
    >
      <Skeleton width="55%" height={12} />
      <Skeleton width="40%" height={24} />
      <Skeleton width="75%" height={12} />
    </AppCard>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.smd } });
