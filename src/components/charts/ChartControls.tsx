import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '@/theme';
import { FilterChip } from '../ui/FilterChip';

type ChartControlsProps = {
  items: readonly { id: string; label: string }[];
  onPress: (id: string) => void;
};

export function ChartControls({ items, onPress }: ChartControlsProps) {
  return (
    <ScrollView
      horizontal
      contentContainerStyle={styles.row}
      showsHorizontalScrollIndicator={false}
    >
      {items.map(item => (
        <FilterChip
          key={item.id}
          label={item.label}
          onPress={() => onPress(item.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ row: { gap: spacing.sm } });
