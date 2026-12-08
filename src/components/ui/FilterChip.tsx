import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme';
import { AppText } from './AppText';

export type FilterChipProps = {
  label: string;
  selected?: boolean;
  variant?: 'date' | 'channel';
  icon?: LucideIcon;
  dotColor?: string;
  disabled?: boolean;
  onPress: () => void;
};

export function FilterChip({
  label,
  selected = false,
  variant = 'date',
  icon: Icon,
  dotColor,
  disabled,
  onPress,
}: FilterChipProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const fill = !selected
    ? colors.surface
    : variant === 'date'
    ? colors.primary
    : colors.inverse;
  const ink = !selected
    ? 'textPrimary'
    : variant === 'date'
    ? 'onPrimary'
    : 'onInverse';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: fill, borderColor: selected ? fill : colors.border },
        (pressed || disabled) && styles.pressed,
      ]}
    >
      {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
      {Icon && <Icon size={15} color={colors[ink]} />}
      <AppText variant="label" tone={ink} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.smd,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  label: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
