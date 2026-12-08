import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from '../ui/AppText';

export type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
};

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.heading}>
        <AppText variant="sectionTitle" accessibilityRole="header">
          {title}
        </AppText>
        {!!subtitle && (
          <AppText variant="bodySmall" tone="textSecondary">
            {subtitle}
          </AppText>
        )}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heading: { flex: 1, gap: spacing.xs },
});
