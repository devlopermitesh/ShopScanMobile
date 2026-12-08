import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius } from '@/theme';

export type ProgressBarProps = {
  value: number | null;
  max?: number;
  label: string;
  color?: string;
  height?: number;
};

export function ProgressBar({
  value,
  max = 100,
  label,
  color,
  height = 8,
}: ProgressBarProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const percent =
    value !== null && Number.isFinite(value) && Number.isFinite(max) && max > 0
      ? Math.min(100, Math.max(0, (value / max) * 100))
      : null;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={
        percent === null
          ? { text: 'Unavailable' }
          : { min: 0, max: 100, now: Math.round(percent) }
      }
      style={[
        styles.track,
        { height, backgroundColor: colors.surfaceSecondary },
      ]}
    >
      {percent !== null && (
        <View
          style={[
            styles.fill,
            { width: `${percent}%`, backgroundColor: color ?? colors.primary },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
