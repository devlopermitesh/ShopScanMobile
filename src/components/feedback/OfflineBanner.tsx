import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { AppText } from '../ui/AppText';

export type OfflineBannerProps = { message?: string };

export function OfflineBanner({
  message = 'You’re offline',
}: OfflineBannerProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.warningSoft }]}>
      <WifiOff size={16} color={colors.warning} />
      <AppText
        tone="warning"
        accessibilityLiveRegion="polite"
        style={styles.label}
      >
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.smd,
    borderRadius: radius.md,
  },
  label: { flex: 1 },
});
