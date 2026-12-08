import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft, Moon, Sun } from 'lucide-react-native';
import { StoreScanLogo } from '@/components/branding';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';

export type AppHeaderProps = {
  title: string;
  subtitle?: string;
  titleAccessory?: React.ReactNode;
  showBrand?: boolean;
  onBack?: () => void;
  statusBadge?: React.ReactNode;
  actions?: React.ReactNode;
  showThemeToggle?: boolean;
};

export function AppHeader({
  title,
  subtitle,
  titleAccessory,
  showBrand,
  onBack,
  statusBadge,
  actions,
  showThemeToggle,
}: AppHeaderProps) {
  const { theme, setPreference } = useAppTheme();
  const titleText = (
    <AppText
      variant="screenTitle"
      accessibilityRole="header"
      style={titleAccessory ? styles.title : undefined}
    >
      {title}
    </AppText>
  );
  const dark = theme.mode === 'dark';
  return (
    <View style={styles.row}>
      {onBack && (
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel="Go back"
          onPress={onBack}
        />
      )}
      {showBrand && <StoreScanLogo size={28} variant="mark" />}
      <View style={styles.heading}>
        {titleAccessory ? (
          <View style={styles.titleRow}>
            {titleText}
            {titleAccessory}
          </View>
        ) : (
          titleText
        )}
        {!!subtitle && (
          <AppText variant="caption" tone="textSecondary">
            {subtitle}
          </AppText>
        )}
        {statusBadge}
      </View>
      {actions}
      {showThemeToggle && (
        <IconButton
          icon={dark ? Sun : Moon}
          accessibilityLabel={
            dark ? 'Switch to light theme' : 'Switch to dark theme'
          }
          onPress={() => setPreference(dark ? 'light' : 'dark')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  title: { flexShrink: 1 },
  heading: { flex: 1, gap: spacing.xs },
});
