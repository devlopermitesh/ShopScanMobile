import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import type { CompareChannelView } from '../utils/compare.mapper';

function StoreBar({
  name,
  channel,
  value,
  max,
  color,
}: {
  name: string;
  channel: string;
  value: number;
  max: number;
  color: string;
}) {
  return (
    <View style={styles.store}>
      <View style={styles.storeRow}>
        <AppText variant="caption" tone="textSecondary" style={styles.storeName}>
          {name}
        </AppText>
        <AppText variant="caption" style={styles.count}>
          {formatCount(value)}
        </AppText>
      </View>
      <ProgressBar
        value={value}
        max={max}
        color={color}
        label={`${name}, ${channel}: ${formatScans(value)}`}
      />
    </View>
  );
}

export type ChannelComparisonRowProps = {
  channel: CompareChannelView;
  max: number;
  leftName: string;
  rightName: string;
  leftColor: string;
  rightColor: string;
};

export function ChannelComparisonRow({
  channel,
  max,
  leftName,
  rightName,
  leftColor,
  rightColor,
}: ChannelComparisonRowProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const Icon = channel.icon;
  return (
    <View
      accessible
      accessibilityLabel={`${channel.label}. ${leftName}: ${formatCount(
        channel.left.humanScans,
      )} human scans. ${rightName}: ${formatCount(
        channel.right.humanScans,
      )} human scans.`}
      style={styles.row}
    >
      <View style={styles.header}>
        {Icon && <Icon size={16} color={channel.color} />}
        <AppText variant="label">{channel.label}</AppText>
      </View>
      <StoreBar
        name={leftName}
        channel={channel.label}
        value={channel.left.humanScans}
        max={max}
        color={leftColor}
      />
      <StoreBar
        name={rightName}
        channel={channel.label}
        value={channel.right.humanScans}
        max={max}
        color={rightColor}
      />
      <View
        style={[styles.rule, { backgroundColor: colors.border }]}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  store: { gap: spacing.xs },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  storeName: { flex: 1 },
  count: { fontVariant: ['tabular-nums'] },
  rule: { height: StyleSheet.hairlineWidth },
});
