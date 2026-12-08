import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '@/theme';
import { AppText } from '../ui/AppText';
import type { ChannelColor } from './channels';

export type ChannelLegendProps = {
  items: readonly (ChannelColor & { valueLabel?: string })[];
  vertical?: boolean;
};

export function ChannelLegend({ items, vertical }: ChannelLegendProps) {
  return (
    <View style={[styles.legend, !vertical && styles.horizontal]}>
      {items.map(item => (
        <View
          key={item.id}
          accessible
          accessibilityLabel={[item.label, item.valueLabel]
            .filter(Boolean)
            .join(', ')}
          style={styles.item}
        >
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <AppText variant="caption" tone="textSecondary" style={styles.label}>
            {item.label}
            {item.valueLabel ? ` · ${item.valueLabel}` : ''}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { gap: spacing.sm },
  horizontal: { flexDirection: 'row', flexWrap: 'wrap' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
  },
  label: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
