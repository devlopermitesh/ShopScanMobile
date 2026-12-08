import React from 'react';
import { View, type DimensionValue } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius } from '@/theme';

export type SkeletonProps = {
  width?: DimensionValue;
  height: number;
  cornerRadius?: number;
};

export function Skeleton({
  width = '100%',
  height,
  cornerRadius = radius.sm,
}: SkeletonProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={{
        width,
        height,
        borderRadius: cornerRadius,
        backgroundColor: colors.surfaceSecondary,
      }}
    />
  );
}
