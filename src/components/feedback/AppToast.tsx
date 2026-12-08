import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react-native';
import Toast, { type ToastConfig } from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, shadows, spacing } from '@/theme';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';

export type AppToastMessage = {
  title: string;
  message?: string;
  tone?: 'success' | 'error' | 'info';
};

export function showAppToast({
  title,
  message,
  tone = 'info',
}: AppToastMessage) {
  Toast.show({
    type: tone,
    text1: title,
    text2: message,
    visibilityTime: 6000,
  });
}

const tones = {
  success: { Icon: CircleCheck, color: 'success' },
  error: { Icon: CircleAlert, color: 'danger' },
  info: { Icon: Info, color: 'accentText' },
} as const;

type ToastContentProps = {
  title?: string;
  message?: string;
  tone: keyof typeof tones;
  onDismiss: () => void;
};

function ToastContent({ title, message, tone, onDismiss }: ToastContentProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { Icon, color } = tones[tone];
  return (
    <View
      style={[
        styles.toast,
        shadows.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <Icon size={20} color={colors[color]} />
      <View
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={styles.copy}
      >
        <AppText variant="label">{title}</AppText>
        {!!message && (
          <AppText variant="caption" tone="textSecondary">
            {message}
          </AppText>
        )}
      </View>
      <IconButton
        icon={X}
        accessibilityLabel="Dismiss notification"
        onPress={onDismiss}
      />
    </View>
  );
}

const toastConfig: ToastConfig = {
  success: ({ text1, text2, hide }) => (
    <ToastContent
      title={text1}
      message={text2}
      tone="success"
      onDismiss={hide}
    />
  ),
  error: ({ text1, text2, hide }) => (
    <ToastContent title={text1} message={text2} tone="error" onDismiss={hide} />
  ),
  info: ({ text1, text2, hide }) => (
    <ToastContent title={text1} message={text2} tone="info" onDismiss={hide} />
  ),
};

export function AppToast() {
  const insets = useSafeAreaInsets();
  return <Toast topOffset={insets.top + spacing.sm} config={toastConfig} />;
}

const styles = StyleSheet.create({
  toast: {
    width: '92%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingLeft: spacing.smd,
    paddingVertical: spacing.xs,
  },
  copy: { flex: 1, gap: spacing.xs },
});
