import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Inbox, type LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { AppButton } from '../ui/AppButton';
import { AppText } from '../ui/AppText';

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'danger';
  action?: { label: string; onPress: () => void };
};

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  tone = 'neutral',
  action,
}: EmptyStateProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={styles.state}>
      <View
        style={[
          styles.icon,
          {
            backgroundColor:
              tone === 'danger' ? colors.dangerSoft : colors.surfaceSecondary,
          },
        ]}
      >
        <Icon
          size={22}
          color={tone === 'danger' ? colors.danger : colors.textSecondary}
        />
      </View>
      <AppText
        variant="sectionTitle"
        align="center"
        accessibilityRole="header"
        accessibilityLiveRegion={tone === 'danger' ? 'polite' : undefined}
      >
        {title}
      </AppText>
      {!!description && (
        <AppText tone="textSecondary" align="center">
          {description}
        </AppText>
      )}
      {action && <AppButton variant="outline" {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  icon: { borderRadius: radius.md, padding: spacing.sm },
});
