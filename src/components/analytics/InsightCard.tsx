import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Lightbulb, type LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppCard } from '../ui/AppCard';
import { AppText } from '../ui/AppText';

export type InsightCardProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
};

export function InsightCard({
  title,
  description,
  icon: Icon = Lightbulb,
  action,
}: InsightCardProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <AppCard style={styles.card}>
      <Icon size={20} color={colors.accentText} />
      <View style={styles.content}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="bodySmall" tone="textSecondary">
          {description}
        </AppText>
        {action}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: spacing.sm },
  content: { flex: 1, gap: spacing.xs },
});
