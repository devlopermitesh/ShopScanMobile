import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { spacing } from '@/theme';
import type { CompareChannelView } from '../utils/compare.mapper';
import { ChannelComparisonRow } from './ChannelComparisonRow';

export type ChannelComparisonSectionProps = {
  channels: readonly CompareChannelView[];
  max: number;
  leftName: string;
  rightName: string;
  leftColor: string;
  rightColor: string;
  filtered: boolean;
};

export function ChannelComparisonSection({
  channels,
  max,
  leftName,
  rightName,
  leftColor,
  rightColor,
  filtered,
}: ChannelComparisonSectionProps) {
  return (
    <AppCard style={styles.card}>
      <SectionHeader
        title="Channel-wise comparison"
        subtitle={
          filtered ? 'Human scans for the selected channel' : 'Human scans by channel'
        }
      />
      {channels.length ? (
        <View style={styles.rows}>
          {channels.map(channel => (
            <ChannelComparisonRow
              key={channel.id}
              channel={channel}
              max={max || 1}
              leftName={leftName}
              rightName={rightName}
              leftColor={leftColor}
              rightColor={rightColor}
            />
          ))}
        </View>
      ) : (
        <AppText tone="textSecondary">
          Channel-level scan activity is unavailable for this selection.
        </AppText>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  rows: { gap: spacing.sm },
});
