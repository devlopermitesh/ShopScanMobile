import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme';

type Props = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  trailing?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function SettingsRow({
  title,
  description,
  icon: Icon,
  trailing,
  onPress,
  accessibilityLabel,
}: Props) {
  const {
    theme: { colors },
  } = useAppTheme();
  const children = (
    <>
      {Icon && (
        <View
          style={[styles.icon, { backgroundColor: colors.surfaceSecondary }]}
        >
          <Icon size={18} color={colors.textSecondary} />
        </View>
      )}
      <View style={styles.labels}>
        <AppText variant="label">{title}</AppText>
        {!!description && (
          <AppText variant="bodySmall" tone="textSecondary">
            {description}
          </AppText>
        )}
      </View>
      {trailing}
      {onPress && <ChevronRight size={18} color={colors.textSecondary} />}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? [title, description].filter(Boolean).join(', ')
      }
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: colors.surfaceSecondary },
      ]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={styles.row}>{children}</View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smd,
    minHeight: touchTarget,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  labels: { flex: 1, gap: spacing.xs },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
