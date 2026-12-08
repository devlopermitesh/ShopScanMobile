import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';

export type ScreenContainerProps = React.PropsWithChildren<{
  scroll?: boolean;
  padded?: boolean;
  edges?: readonly Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: ScrollViewProps['refreshControl'];
}>;

export function ScreenContainer({
  children,
  scroll,
  padded = true,
  contentStyle,
  refreshControl,
  edges,
}: ScreenContainerProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const content = [padded && styles.padding, contentStyle];
  return (
    <SafeAreaView
      edges={edges}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {scroll ? (
        <ScrollView
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={content}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screen, content]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  padding: { padding: spacing.md },
});
