import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';
import { SignUpScreen } from '@/features/auth/screens/SignUpScreen';
import type { AuthMode } from '@/features/auth/types/auth.types';
import { accessStackOptions } from './navigation.config';
import type { AuthStackParamList } from './navigation.types';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator<AuthStackParamList>();

type Props = {
  busy: boolean;
  error: boolean;
  startAuth: (mode: AuthMode) => Promise<void>;
};

export function AuthNavigator({ busy, error, startAuth }: Props) {
  return (
    <Stack.Navigator screenOptions={accessStackOptions}>
      <Stack.Screen name={ROUTES.Login}>
        {({ navigation }) => (
          <LoginScreen
            busy={busy}
            error={error}
            onSignIn={() => startAuth('sign-in')}
            onSignUp={() => navigation.navigate(ROUTES.SignUp)}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name={ROUTES.SignUp}>
        {({ navigation }) => (
          <SignUpScreen
            busy={busy}
            error={error}
            onSignUp={() => startAuth('sign-up')}
            onSignIn={navigation.goBack}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
