import React from 'react';
import {
  WorkspaceActionScreen,
  type WorkspaceActions,
} from '../components/WorkspaceActionScreen';

type Props = WorkspaceActions & {
  pending: boolean;
  canManageBilling?: boolean;
};

export function SubscriptionRequiredScreen({
  pending,
  canManageBilling,
  ...actions
}: Props) {
  return (
    <WorkspaceActionScreen
      {...actions}
      title={
        pending
          ? 'Subscription confirmation pending'
          : 'Workspace access unavailable'
      }
      description={
        pending
          ? 'Your subscription is waiting for confirmation. Check access again for the latest status.'
          : 'Your workspace needs an active entitlement. Contact your workspace administrator for access.'
      }
      websiteAction={canManageBilling ? 'Open workspace setup' : undefined}
    />
  );
}
