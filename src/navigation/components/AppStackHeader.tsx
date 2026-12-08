import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type {
  NativeStackHeaderProps,
  NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { AppHeader } from '@/components/layout/AppHeader';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';

export function AppStackHeader({
  back,
  navigation,
  options,
  route,
  showThemeToggle,
}: NativeStackHeaderProps & { showThemeToggle?: boolean }) {
  const {
    theme: { colors },
  } = useAppTheme();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.header,
        { backgroundColor: colors.surface, borderBottomColor: colors.border },
      ]}
    >
      <AppHeader
        title={options.title ?? route.name}
        showBrand={!back}
        showThemeToggle={showThemeToggle}
        onBack={back ? navigation.goBack : undefined}
      />
    </SafeAreaView>
  );
}

export const featureStackOptions = {
  header: props => <AppStackHeader {...props} />,
} satisfies NativeStackNavigationOptions;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
