import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, touchTarget, type ThemeColors } from '@/theme';
import { AppText } from './AppText';

export type AppButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  loading?: boolean;
  leadingIcon?: LucideIcon;
  trailingIcon?: LucideIcon;
};

const variants = {
  primary: ['primary', 'onPrimary'],
  secondary: ['surfaceSecondary', 'textPrimary'],
  outline: ['surface', 'textPrimary'],
  ghost: [undefined, 'accentText'],
  danger: ['dangerSoft', 'danger'],
} satisfies Record<
  NonNullable<AppButtonProps['variant']>,
  [keyof ThemeColors | undefined, keyof ThemeColors]
>;

export function AppButton({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  leadingIcon: Leading,
  trailingIcon: Trailing,
  style,
  accessibilityState,
  ...props
}: AppButtonProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [fill, ink] = variants[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityState={{
        ...accessibilityState,
        disabled: inactive,
        busy: loading,
      }}
      disabled={inactive}
      style={state => [
        styles.base,
        {
          backgroundColor: fill ? colors[fill] : undefined,
          borderColor:
            variant === 'outline' ? colors.controlBorder : 'transparent',
        },
        (state.pressed || disabled) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[ink]} />
      ) : (
        Leading && <Leading size={17} color={colors[ink]} />
      )}
      <AppText variant="label" tone={ink} align="center" style={styles.label}>
        {label}
      </AppText>
      {!loading && Trailing && <Trailing size={17} color={colors[ink]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dimmed: { opacity: 0.65 },
  label: { flexShrink: 1 },
});
