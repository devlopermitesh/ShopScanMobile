import React, { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, textVariants, touchTarget } from '@/theme';
import { AppText } from './AppText';

export type AppInputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: LucideIcon;
  trailing?: React.ReactNode;
  inputComponent?: React.ComponentType<Omit<TextInputProps, 'ref'>>;
};

export const AppInput = forwardRef<
  React.ComponentRef<typeof TextInput>,
  AppInputProps
>(function AppInputField(
  {
    label,
    hint,
    error,
    leadingIcon: Leading,
    trailing,
    inputComponent: Input,
    editable = true,
    style,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const message = error || hint;
  const inputProps: Omit<TextInputProps, 'ref'> = {
    ...props,
    editable,
    placeholderTextColor: props.placeholderTextColor ?? colors.textMuted,
    accessibilityLabel: props.accessibilityLabel ?? label,
    accessibilityHint: props.accessibilityHint ?? message,
    accessibilityState: { ...props.accessibilityState, disabled: !editable },
    onFocus: event => {
      setFocused(true);
      onFocus?.(event);
    },
    onBlur: event => {
      setFocused(false);
      onBlur?.(event);
    },
    style: [
      textVariants.body,
      styles.input,
      { color: colors.textPrimary },
      style,
    ],
  };
  return (
    <View style={styles.group}>
      {!!label && <AppText variant="label">{label}</AppText>}
      <View
        style={[
          styles.field,
          {
            borderColor: error
              ? colors.danger
              : focused
              ? colors.accentText
              : colors.controlBorder,
            backgroundColor: editable
              ? colors.surface
              : colors.surfaceSecondary,
          },
        ]}
      >
        {Leading && <Leading size={17} color={colors.textSecondary} />}
        {Input ? (
          <Input {...inputProps} />
        ) : (
          <TextInput {...inputProps} ref={ref} />
        )}
        {trailing}
      </View>
      {!!message && (
        <AppText
          variant="caption"
          tone={error ? 'danger' : 'textSecondary'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {message}
        </AppText>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.smd,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  input: {
    flex: 1,
    minHeight: touchTarget,
    paddingHorizontal: 0,
    paddingVertical: spacing.sm,
  },
});
