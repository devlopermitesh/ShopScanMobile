import React from 'react';
import { StyleSheet, Switch, View, type SwitchProps } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing, touchTarget } from '@/theme';
import { AppText } from './AppText';

export type AppSwitchProps = SwitchProps & { label: string };

export function AppSwitch({ label, ...props }: AppSwitchProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={styles.row}>
      <AppText style={styles.label} importantForAccessibility="no">
        {label}
      </AppText>
      <Switch
        trackColor={{ false: colors.controlBorder, true: colors.primary }}
        thumbColor={colors.inverse}
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        style={[styles.target, props.style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  label: { flex: 1 },
  target: { minWidth: touchTarget, minHeight: touchTarget },
});
