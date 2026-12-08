import React from 'react';
import {
  WorkspaceActionScreen,
  type WorkspaceActions,
} from '../components/WorkspaceActionScreen';

export function WorkspaceSetupRequiredScreen(actions: WorkspaceActions) {
  return (
    <WorkspaceActionScreen
      {...actions}
      title="Set up your business workspace"
      description="Your account is ready. Complete your business setup to access StoreScan analytics."
      websiteAction="Open workspace setup"
    />
  );
}
