import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { WorkspaceActions } from '@/features/workspace/components/WorkspaceActionScreen';
import { SubscriptionRequiredScreen } from '@/features/workspace/screens/SubscriptionRequiredScreen';
import { WorkspaceSetupRequiredScreen } from '@/features/workspace/screens/WorkspaceSetupRequiredScreen';
import { WorkspaceUnavailableScreen } from '@/features/workspace/screens/WorkspaceUnavailableScreen';
import { accessStackOptions } from './navigation.config';
import type { WorkspaceStackParamList } from './navigation.types';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator<WorkspaceStackParamList>();

type Props = WorkspaceActions & {
  routeName: keyof WorkspaceStackParamList;
  canManageBilling?: boolean;
  logoutFailed: boolean;
};

export function WorkspaceNavigator({
  routeName,
  canManageBilling,
  logoutFailed,
  ...actions
}: Props) {
  return (
    <Stack.Navigator screenOptions={accessStackOptions}>
      <Stack.Screen name={routeName}>
        {() => {
          switch (routeName) {
            case ROUTES.WorkspaceSetup:
              return <WorkspaceSetupRequiredScreen {...actions} />;
            case ROUTES.PaymentPending:
            case ROUTES.SubscriptionRequired:
              return (
                <SubscriptionRequiredScreen
                  {...actions}
                  pending={routeName === ROUTES.PaymentPending}
                  canManageBilling={canManageBilling}
                />
              );
            case ROUTES.PermissionDenied:
            case ROUTES.WorkspaceUnavailable:
              return (
                <WorkspaceUnavailableScreen
                  {...actions}
                  denied={routeName === ROUTES.PermissionDenied}
                  logoutFailed={logoutFailed}
                />
              );
          }
        }}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
