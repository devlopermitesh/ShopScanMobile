import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AccountScreen } from '@/components/layout/AccountScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { spacing } from '@/theme';

type Props = {
  title: string;
  description: string;
  action: string;
  switchAction: string;
  busy: boolean;
  error: boolean;
  onContinue: () => void;
  onSwitch: () => void;
};

export function AuthEntry({
  title,
  description,
  action,
  switchAction,
  busy,
  error,
  onContinue,
  onSwitch,
}: Props) {
  return (
    <AccountScreen title={title} description={description}>
      {error && (
        <AppText tone="danger" accessibilityRole="alert">
          Could not open secure authentication. Try again.
        </AppText>
      )}
      <View style={styles.actions}>
        <AppButton label={action} loading={busy} onPress={onContinue} />
        <AppButton
          label={switchAction}
          variant="ghost"
          disabled={busy}
          onPress={onSwitch}
        />
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.sm } });
