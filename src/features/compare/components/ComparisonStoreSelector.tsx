import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { ArrowLeftRight, Store } from 'lucide-react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';

export type ComparisonStoreSelectorProps = {
  leftName: string;
  rightName: string;
  leftCity?: string;
  rightCity?: string;
  leftColor: string;
  rightColor: string;
  onChangeLeft: () => void;
  onChangeRight: () => void;
  onSwap: () => void;
};

function StoreSelectionCard({
  label,
  name,
  city,
  color,
  onChange,
}: {
  label: string;
  name: string;
  city?: string;
  color: string;
  onChange: () => void;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <AppCard style={[styles.card, { borderLeftColor: color }]}>
      <View style={styles.series}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <AppText variant="caption" tone="textSecondary">
          {label}
        </AppText>
      </View>
      <View style={styles.identity}>
        <View
          style={[styles.icon, { backgroundColor: colors.surfaceSecondary }]}
        >
          <Store size={18} color={colors.textSecondary} />
        </View>
        <View style={styles.name}>
          <AppText variant="label" numberOfLines={2}>
            {name}
          </AppText>
          {!!city && (
            <AppText variant="caption" tone="textSecondary" numberOfLines={1}>
              {city}
            </AppText>
          )}
        </View>
      </View>
      <AppButton
        label="Change store"
        variant="ghost"
        onPress={onChange}
        accessibilityLabel={`Change ${label}`}
      />
    </AppCard>
  );
}

export function ComparisonStoreSelector({
  leftName,
  rightName,
  leftCity,
  rightCity,
  leftColor,
  rightColor,
  onChangeLeft,
  onChangeRight,
  onSwap,
}: ComparisonStoreSelectorProps) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= 1.4;
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={styles.section}>
      <View style={[styles.pair, stacked && styles.pairStacked]}>
        <StoreSelectionCard
          label="Store A"
          name={leftName}
          city={leftCity}
          color={leftColor}
          onChange={onChangeLeft}
        />
        <View
          style={[
            styles.vs,
            {
              backgroundColor: colors.surfaceSecondary,
              borderColor: colors.border,
            },
          ]}
        >
          <AppText variant="caption" weight="700" tone="textSecondary">
            VS
          </AppText>
        </View>
        <StoreSelectionCard
          label="Store B"
          name={rightName}
          city={rightCity}
          color={rightColor}
          onChange={onChangeRight}
        />
      </View>
      <AppButton
        label="Swap stores"
        variant="ghost"
        leadingIcon={ArrowLeftRight}
        onPress={onSwap}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  pair: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.sm },
  pairStacked: { flexDirection: 'column', alignItems: 'stretch' },
  card: { flex: 1, gap: spacing.sm, borderLeftWidth: 3 },
  series: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  name: { flex: 1, gap: spacing.xs },
  vs: {
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
