import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, type ThemeColors } from '@/theme';
import { AppText } from '../ui/AppText';

export type GrowthIndicatorProps = {
  direction: 'positive' | 'negative' | 'neutral' | 'unavailable';
  label?: string;
  prominent?: boolean;
};

const states = {
  positive: {
    Icon: ArrowUpRight,
    ink: 'success',
    fill: 'successSoft',
    description: 'Increase',
  },
  negative: {
    Icon: ArrowDownRight,
    ink: 'danger',
    fill: 'dangerSoft',
    description: 'Decrease',
  },
  neutral: {
    Icon: Minus,
    ink: 'textSecondary',
    fill: 'surfaceSecondary',
    description: 'No change',
  },
  unavailable: {
    Icon: Minus,
    ink: 'textSecondary',
    fill: 'surfaceSecondary',
    description: 'Growth unavailable',
  },
} satisfies Record<
  GrowthIndicatorProps['direction'],
  {
    Icon: typeof Minus;
    ink: keyof ThemeColors;
    fill: keyof ThemeColors;
    description: string;
  }
>;

export function GrowthIndicator({
  direction,
  label,
  prominent,
}: GrowthIndicatorProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { Icon, ink, fill, description } = states[direction];
  return (
    <View
      accessible
      accessibilityLabel={label ? `${description}, ${label}` : description}
      style={[styles.pill, { backgroundColor: colors[fill] }]}
    >
      <Icon size={14} color={colors[ink]} />
      <AppText
        tone={ink}
        variant={prominent ? 'metric' : 'caption'}
        style={styles.label}
      >
        {label ?? description}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: { flexShrink: 1 },
});
