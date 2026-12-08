import React, { useCallback, useEffect, useRef } from 'react';
import {
  BackHandler,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { SectionHeader } from '../layout/SectionHeader';
import { IconButton } from '../ui/IconButton';
import { X } from 'lucide-react-native';

export type AppBottomSheetProps = React.PropsWithChildren<{
  open: boolean;
  onDismiss: () => void;
  title: string;
  snapPoints?: (string | number)[];
  scrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}>;

const defaultSnapPoints = ['55%', '85%'];

export function AppBottomSheet({
  open,
  onDismiss,
  title,
  snapPoints = defaultSnapPoints,
  scrollable = true,
  contentStyle,
  children,
}: AppBottomSheetProps) {
  const sheet = useRef<BottomSheetModal>(null);
  const requestedOpen = useRef(open);
  const {
    theme: { colors },
  } = useAppTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    requestedOpen.current = open;
    if (!open) {
      sheet.current?.dismiss();
      return;
    }
    sheet.current?.present();
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onDismiss();
        return true;
      },
    );
    return () => subscription.remove();
  }, [open, onDismiss]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        style={[props.style, { backgroundColor: colors.overlay }]}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.42}
        pressBehavior="close"
        accessibilityLabel="Dismiss sheet"
      />
    ),
    [colors.overlay],
  );

  return (
    <BottomSheetModal
      ref={sheet}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      onDismiss={() => {
        if (requestedOpen.current) {
          onDismiss();
        }
      }}
      topInset={insets.top}
      backgroundStyle={[styles.background, { backgroundColor: colors.surface }]}
      handleIndicatorStyle={{ backgroundColor: colors.controlBorder }}
      backdropComponent={renderBackdrop}
    >
      {scrollable ? (
        <BottomSheetScrollView
          contentContainerStyle={[
            styles.content,
            contentStyle,
            { paddingBottom: insets.bottom + spacing.md },
          ]}
          keyboardShouldPersistTaps="handled"
          accessibilityViewIsModal
        >
          <SectionHeader
            title={title}
            action={
              <IconButton
                icon={X}
                accessibilityLabel="Close sheet"
                onPress={onDismiss}
              />
            }
          />
          {children}
        </BottomSheetScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.fill,
            contentStyle,
            { paddingBottom: insets.bottom + spacing.md },
          ]}
          accessibilityViewIsModal
        >
          <SectionHeader
            title={title}
            action={
              <IconButton
                icon={X}
                accessibilityLabel="Close sheet"
                onPress={onDismiss}
              />
            }
          />
          {children}
        </View>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  background: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },
  fill: { flex: 1 },
});
