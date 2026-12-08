import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Link } from 'lucide-react-native';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import type { ChannelAnalytics } from '../schemas/channel-analytics.schema';
import type { ChannelAnalyticsView } from '../utils/channel-analytics.mapper';

export function ChannelSummaryCard({
  data,
  view,
  periodLabel,
}: {
  data: ChannelAnalytics;
  view: ChannelAnalyticsView;
  periodLabel: string;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  const Icon = view.descriptor.icon ?? Link;
  return (
    <AppCard style={styles.card}>
      <View
        style={[styles.icon, { backgroundColor: colors.surfaceSecondary }]}
      >
        <Icon size={24} color={view.descriptor.color} />
      </View>
      <View style={styles.body}>
        <AppText variant="sectionTitle" accessibilityRole="header">
          {data.channelName}
        </AppText>
        <AppText variant="caption" tone="textSecondary">
          {periodLabel}
        </AppText>
      </View>
      <View style={styles.total}>
        <AppText variant="metric">{formatCount(data.totals.humanScans)}</AppText>
        <AppText variant="caption" tone="textSecondary">
          scans
        </AppText>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.smd },
  icon: {
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  body: { flex: 1, gap: spacing.xs },
  total: { alignItems: 'flex-end' },
});
