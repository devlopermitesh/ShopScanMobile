import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
  type PressableProps,
} from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, shadows, spacing, touchTarget } from '@/theme';

export type AppCardProps = ViewProps & {
  variant?: 'default' | 'elevated' | 'interactive';
  onPress?: PressableProps['onPress'];
};

export function AppCard({
  onPress,
  variant = onPress ? 'interactive' : 'default',
  style,
  children,
  ...props
}: AppCardProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor:
        variant === 'interactive' ? colors.controlBorder : colors.border,
    },
    variant === 'elevated' && [shadows.card, { shadowColor: colors.shadow }],
    style,
  ];
  if (onPress) {
    return (
      <Pressable
        {...props}
        onPress={onPress}
        accessibilityRole={props.accessibilityRole ?? 'button'}
        style={({ pressed }) => [
          cardStyle,
          styles.touch,
          pressed && { backgroundColor: colors.surfaceSecondary },
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View {...props} style={cardStyle}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card, padding: spacing.md },
  touch: { minHeight: touchTarget },
});
