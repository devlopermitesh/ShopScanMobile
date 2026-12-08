import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';

export type DividerProps = ViewProps & {
  orientation?: 'horizontal' | 'vertical';
};

export function Divider({
  orientation = 'horizontal',
  style,
  ...props
}: DividerProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View
      accessible={false}
      {...props}
      style={[styles[orientation], { backgroundColor: colors.border }, style]}
    />
  );
}

const styles = StyleSheet.create({
  horizontal: { height: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
  vertical: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
