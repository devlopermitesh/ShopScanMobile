import React, { useMemo } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useAppAccess } from '@/features/auth/hooks/useAppAccess';
import { VerifiedWorkspaceContext } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { WorkspaceNavigator } from './WorkspaceNavigator';
import { accessStackOptions } from './navigation.config';
import type { RootStackParamList } from './navigation.types';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator<RootStackParamList>();

const workspaceRoutes = {
  company_required: ROUTES.WorkspaceSetup,
  subscription_required: ROUTES.SubscriptionRequired,
  payment_pending: ROUTES.PaymentPending,
  permission_denied: ROUTES.PermissionDenied,
  recoverable_error: ROUTES.WorkspaceUnavailable,
} as const;

export function RootNavigator() {
  const {
    access,
    authError,
    logoutFailed,
    checkAccess,
    startAuth,
    signOut,
    getToken,
    reportDenial,
  } = useAppAccess();
  const { state, sessionId } = access;
  const workspaceContext = useMemo(() => {
    if (access.state !== 'authenticated') return null;
    const { workspace, signal } = access;
    return {
      workspace,
      signal,
      getToken: () => getToken(workspace),
      reportDenial: (status: Parameters<typeof reportDenial>[1]) =>
        reportDenial(workspace, status),
    };
  }, [access, getToken, reportDenial]);

  let screen: React.ReactElement;
  switch (state) {
    case 'initializing':
    case 'checking_workspace':
      screen = (
        <Stack.Screen name={ROUTES.Startup}>
          {() => (
            <ScreenContainer>
              <LoadingState
                label={
                  state === 'initializing'
                    ? 'Loading StoreScan'
                    : 'Checking workspace access'
                }
              />
            </ScreenContainer>
          )}
        </Stack.Screen>
      );
      break;
    case 'unauthenticated':
    case 'authenticating':
    case 'verifying_email':
      screen = (
        <Stack.Screen name={ROUTES.Auth}>
          {() => (
            <AuthNavigator
              busy={state !== 'unauthenticated'}
              error={authError}
              startAuth={startAuth}
            />
          )}
        </Stack.Screen>
      );
      break;
    case 'authenticated':
      screen = (
        <Stack.Screen name={ROUTES.MainTabs} navigationKey={sessionId}>
          {() => (
            <VerifiedWorkspaceContext.Provider value={workspaceContext}>
              <MainTabNavigator onSignOut={signOut} />
            </VerifiedWorkspaceContext.Provider>
          )}
        </Stack.Screen>
      );
      break;
    default:
      screen = (
        <Stack.Screen name={ROUTES.Workspace}>
          {() => (
            <WorkspaceNavigator
              routeName={workspaceRoutes[state]}
              onCheck={checkAccess}
              onSignOut={sessionId || logoutFailed ? signOut : undefined}
              canManageBilling={access.canManageBilling}
              logoutFailed={logoutFailed}
            />
          )}
        </Stack.Screen>
      );
      break;
  }

  return (
    <Stack.Navigator screenOptions={accessStackOptions}>
      {screen}
    </Stack.Navigator>
  );
}
