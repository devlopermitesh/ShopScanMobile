import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, type ThemeColors } from '@/theme';
import { AppText } from './AppText';

export type StatusBadgeProps = {
  label: string;
  tone?: 'neutral' | 'success' | 'danger' | 'warning';
};

const palette = {
  neutral: ['surfaceSecondary', 'textSecondary'],
  success: ['successSoft', 'success'],
  danger: ['dangerSoft', 'danger'],
  warning: ['warningSoft', 'warning'],
} satisfies Record<
  NonNullable<StatusBadgeProps['tone']>,
  [keyof ThemeColors, keyof ThemeColors]
>;

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [fill, ink] = palette[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[fill] }]}>
      <AppText variant="caption" tone={ink} weight="600">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
