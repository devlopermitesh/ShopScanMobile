import React from 'react';
import { StyleSheet, View, type PressableProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AppCard } from '../ui/AppCard';
import { AppText } from '../ui/AppText';
import { GrowthIndicator, type GrowthIndicatorProps } from './GrowthIndicator';

export type MetricCardProps = {
  label: string;
  value?: number | string;
  description?: string;
  icon?: LucideIcon;
  iconColor?: string;
  growth?: GrowthIndicatorProps;
  onPress?: PressableProps['onPress'];
  accessibilityHint?: string;
};

export function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  iconColor,
  growth,
  onPress,
  accessibilityHint,
}: MetricCardProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <AppCard
      onPress={onPress}
      accessibilityHint={accessibilityHint}
      style={styles.card}
      accessibilityLabel={
        onPress
          ? [
              label,
              value,
              description,
              growth?.direction && `Growth ${growth.direction}`,
              growth?.label,
            ]
              .filter(part => part !== undefined && part !== '')
              .join(', ')
          : undefined
      }
    >
      <View style={styles.labelRow}>
        <AppText variant="label" tone="textSecondary" style={styles.label}>
          {label}
        </AppText>
        {Icon && <Icon size={16} color={iconColor ?? colors.accentText} />}
      </View>
      {value !== undefined && (
        <AppText variant="metric">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </AppText>
      )}
      {growth && <GrowthIndicator {...growth} />}
      {!!description && (
        <AppText variant="caption" tone="textSecondary">
          {description}
        </AppText>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: spacing.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { flex: 1 },
});
