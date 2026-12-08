import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing, touchTarget } from '@/theme';

const iconSize = 22;

export function AppTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const {
    theme: { colors },
  } = useAppTheme();

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderTopColor: colors.border },
      ]}
    >
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const selected = state.index === index;
          const tone = selected ? 'accentText' : 'textMuted';

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              accessibilityState={{ selected }}
              onLongPress={() =>
                navigation.emit({ type: 'tabLongPress', target: route.key })
              }
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!selected && !event.defaultPrevented) {
                  navigation.dispatch({
                    ...CommonActions.navigate(route.name, route.params),
                    target: state.key,
                  });
                }
              }}
              style={({ pressed }) => [
                styles.tab,
                pressed && { backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.icon,
                  selected && { backgroundColor: colors.primarySoft },
                ]}
              >
                {options.tabBarIcon?.({
                  focused: selected,
                  color: colors[tone],
                  size: iconSize,
                })}
              </View>
              <AppText
                variant="caption"
                tone={tone}
                weight={selected ? '600' : '500'}
                align="center"
              >
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: touchTarget,
    minWidth: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  icon: {
    maxWidth: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.smd,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
