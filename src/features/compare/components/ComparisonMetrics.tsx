import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MetricCard } from '@/components/analytics/MetricCard';
import { ChannelLegend } from '@/components/analytics/ChannelLegend';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import { spacing } from '@/theme';
import type { CompareResponse } from '../schemas/compare.schema';

export type ComparisonMetricsProps = {
  left: CompareResponse['left'];
  right: CompareResponse['right'];
  leftColor: string;
  rightColor: string;
  periodLabel: string;
  onOpenLeft: () => void;
  onOpenRight: () => void;
};

export function ComparisonMetrics({
  left,
  right,
  leftColor,
  rightColor,
  periodLabel,
  onOpenLeft,
  onOpenRight,
}: ComparisonMetricsProps) {
  return (
    <View style={styles.section}>
      <SectionHeader title="Performance overview" subtitle={periodLabel} />
      <ChannelLegend
        items={[
          { id: 'left', label: left.storeName, color: leftColor },
          { id: 'right', label: right.storeName, color: rightColor },
        ]}
      />
      <TwoColumnGrid>
        <MetricCard
          label="Human scans"
          value={formatCount(left.totals.humanScans)}
          description={left.storeName}
          onPress={onOpenLeft}
          accessibilityHint="Opens store analytics"
        />
        <MetricCard
          label="Human scans"
          value={formatCount(right.totals.humanScans)}
          description={right.storeName}
          onPress={onOpenRight}
          accessibilityHint="Opens store analytics"
        />
        <MetricCard
          label="Raw hits"
          value={formatCount(left.totals.rawHits)}
          description={left.storeName}
          onPress={onOpenLeft}
          accessibilityHint="Opens store analytics"
        />
        <MetricCard
          label="Raw hits"
          value={formatCount(right.totals.rawHits)}
          description={right.storeName}
          onPress={onOpenRight}
          accessibilityHint="Opens store analytics"
        />
      </TwoColumnGrid>
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
