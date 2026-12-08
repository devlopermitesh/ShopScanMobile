import React from 'react';
import { AccountScreen } from '@/components/layout/AccountScreen';
import { AppButton } from '@/components/ui/AppButton';
import {
  WorkspaceActionScreen,
  type WorkspaceActions,
} from '../components/WorkspaceActionScreen';

type Props = WorkspaceActions & {
  denied: boolean;
  logoutFailed: boolean;
};

export function WorkspaceUnavailableScreen({
  denied,
  logoutFailed,
  ...actions
}: Props) {
  if (logoutFailed) {
    return (
      <AccountScreen
        title="Sign out incomplete"
        description="Check your connection and try signing out again."
      >
        <AppButton label="Retry sign out" onPress={actions.onSignOut} />
      </AccountScreen>
    );
  }
  return (
    <WorkspaceActionScreen
      {...actions}
      title={
        denied ? 'Workspace access denied' : 'Could not check workspace access'
      }
      description={
        denied
          ? 'Ask your workspace administrator to check your membership and analytics permissions.'
          : 'Access could not be verified. Check your connection and try again.'
      }
    />
  );
}
