import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, Store } from 'lucide-react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme';
import { AppText } from '@/components/ui/AppText';
import type { CompareStoreRow } from '../schemas/compare.schema';

export type CompareStorePickerRowProps = {
  store: CompareStoreRow;
  disabledLabel?: string;
  onSelect: (store: CompareStoreRow) => void;
};

export function CompareStorePickerRow({
  store,
  disabledLabel,
  onSelect,
}: CompareStorePickerRowProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const disabled = Boolean(disabledLabel);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        store.name,
        store.city,
        store.isActive ? undefined : 'Inactive store',
        disabledLabel,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={
        disabled ? disabledLabel : 'Select this store for comparison'
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onSelect(store)}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.border },
        pressed && { backgroundColor: colors.surfaceSecondary },
        disabled && styles.disabled,
      ]}
    >
      <View
        style={[styles.icon, { backgroundColor: colors.surfaceSecondary }]}
      >
        <Store size={18} color={colors.textSecondary} />
      </View>
      <View style={styles.name}>
        <AppText variant="label" numberOfLines={2}>
          {store.name}
        </AppText>
        {!!store.city && (
          <AppText variant="caption" tone="textSecondary">
            {store.city}
          </AppText>
        )}
        {!store.isActive && (
          <AppText variant="caption" tone="textSecondary">
            Inactive store
          </AppText>
        )}
      </View>
      {disabledLabel ? (
        <AppText variant="caption" tone="textSecondary">
          {disabledLabel}
        </AppText>
      ) : (
        <ChevronRight size={18} color={colors.textSecondary} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smd,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  name: { flex: 1, gap: spacing.xs },
  disabled: { opacity: 0.55 },
});
