import React from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, touchTarget } from '@/theme';

export type IconButtonProps = Omit<
  PressableProps,
  'children' | 'accessibilityLabel'
> & {
  icon: LucideIcon;
  accessibilityLabel: string;
  variant?: 'ghost' | 'secondary';
};

export function IconButton({
  icon: Icon,
  variant = 'ghost',
  style,
  disabled,
  ...props
}: IconButtonProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ ...props.accessibilityState, disabled }}
      style={state => [
        styles.button,
        (variant === 'secondary' || state.pressed) && {
          backgroundColor: colors.surfaceSecondary,
        },
        disabled && styles.disabled,
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Icon size={20} color={colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  disabled: { opacity: 0.5 },
});
