import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Layers, Link } from 'lucide-react-native';
import { spacing } from '@/theme';
import { FilterChip } from '../ui/FilterChip';
import type { ChannelOption } from './channels';

export type ChannelFilterProps = {
  channels: readonly ChannelOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  allLabel?: string;
  showAll?: boolean;
  disabled?: boolean;
};

export function ChannelFilter({
  channels,
  value,
  onChange,
  allLabel = 'All channels',
  showAll = true,
  disabled,
}: ChannelFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {showAll && (
        <FilterChip
          label={allLabel}
          disabled={disabled}
          variant="channel"
          selected={value === null}
          icon={Layers}
          onPress={() => onChange(null)}
        />
      )}
      {channels.map(channel => (
        <FilterChip
          key={channel.id}
          label={channel.label}
          disabled={disabled}
          variant="channel"
          selected={value === channel.id}
          icon={channel.icon ?? Link}
          dotColor={channel.color}
          onPress={() => onChange(channel.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ row: { gap: spacing.sm } });
