import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronDown, ChevronUp, Store } from 'lucide-react-native';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import type { StoreQrGroup } from '../utils/qr-groups';

export function StoreQrHeading({
  group,
  expanded,
  onPress,
}: {
  group: StoreQrGroup;
  expanded: boolean;
  onPress: () => void;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  const Arrow = expanded ? ChevronUp : ChevronDown;
  const count = `${formatCount(group.codes.length)} ${
    group.codes.length === 1 ? 'QR code' : 'QR codes'
  }`;
  return (
    <AppCard
      style={styles.row}
      accessibilityLabel={[
        group.name,
        group.city,
        count,
        group.active ? null : 'Inactive store',
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={expanded ? 'Collapse QR codes' : 'Expand QR codes'}
      accessibilityState={{ expanded }}
      onPress={onPress}
    >
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <Store size={19} color={colors.accentText} />
      </View>
      <View style={styles.info}>
        <AppText variant="label">{group.name}</AppText>
        <AppText variant="caption" tone="textSecondary">
          {[group.city, count].filter(Boolean).join(' · ')}
        </AppText>
        {!group.active && <StatusBadge label="Inactive store" />}
      </View>
      <Arrow size={19} color={colors.textSecondary} />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.smd },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: spacing.xs },
});
