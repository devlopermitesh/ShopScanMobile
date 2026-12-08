import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { textVariants, type TextVariant, type ThemeColors } from '@/theme';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: keyof ThemeColors;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
};

export function AppText({
  variant = 'body',
  tone = 'textPrimary',
  align,
  weight,
  style,
  ...props
}: AppTextProps) {
  const { theme } = useAppTheme();
  return (
    <Text
      {...props}
      style={[
        textVariants[variant],
        { color: theme.colors[tone], textAlign: align },
        weight && { fontWeight: weight },
        style,
      ]}
    />
  );
}
