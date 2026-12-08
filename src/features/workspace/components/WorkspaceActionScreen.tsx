import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { AccountScreen } from '@/components/layout/AccountScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { webConfig } from '@/config/web.config';
import { spacing } from '@/theme';

export type WorkspaceActions = {
  onCheck: () => void;
  onSignOut?: () => void;
};

type Props = WorkspaceActions & {
  title: string;
  description: string;
  websiteAction?: string;
};

export function WorkspaceActionScreen({
  title,
  description,
  websiteAction,
  onCheck,
  onSignOut,
}: Props) {
  const [launchError, setLaunchError] = useState(false);
  const [opening, setOpening] = useState(false);
  const setupUrl = websiteAction ? webConfig.workspaceSetupUrl : null;

  const openWebsite = async () => {
    if (!setupUrl) {
      return;
    }
    setOpening(true);
    setLaunchError(false);
    try {
      await Linking.openURL(setupUrl);
    } catch {
      setLaunchError(true);
    } finally {
      setOpening(false);
    }
  };

  return (
    <AccountScreen title={title} description={description}>
      {setupUrl && (
        <AppText tone="textSecondary">
          If the browser asks you to sign in, use the same StoreScan account.
        </AppText>
      )}
      {launchError && (
        <AppText tone="danger" accessibilityRole="alert">
          Could not open the website. Try again.
        </AppText>
      )}
      <View style={styles.actions}>
        {setupUrl && websiteAction && (
          <AppButton
            label={websiteAction}
            loading={opening}
            onPress={openWebsite}
          />
        )}
        <AppButton
          label="Check access again"
          variant={setupUrl ? 'outline' : 'primary'}
          onPress={onCheck}
          disabled={opening}
        />
        {onSignOut && (
          <AppButton
            label="Sign out"
            variant="ghost"
            onPress={onSignOut}
            disabled={opening}
          />
        )}
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.sm } });
