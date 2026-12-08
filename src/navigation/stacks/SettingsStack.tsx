import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { CompanyInformationScreen } from '@/features/settings/screens/CompanyInformationScreen';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import { SubscriptionInformationScreen } from '@/features/settings/screens/SubscriptionInformationScreen';
import {
  AppStackHeader,
  featureStackOptions,
} from '../components/AppStackHeader';
import { tabConfig } from '../navigation.config';
import type { SettingsStackParamList } from '../navigation.types';
import { ROUTES } from '../routes';

const Stack = createNativeStackNavigator<SettingsStackParamList>();
const settingsOptions = {
  title: tabConfig.Settings.title,
  header: props => <AppStackHeader {...props} showThemeToggle />,
} satisfies NativeStackNavigationOptions;

export function SettingsStack({ onSignOut }: { onSignOut: () => void }) {
  return (
    <Stack.Navigator screenOptions={featureStackOptions}>
      <Stack.Screen name={ROUTES.SettingsHome} options={settingsOptions}>
        {({ navigation }) => (
          <SettingsScreen
            onSignOut={onSignOut}
            onOpenCompany={() => navigation.navigate(ROUTES.CompanyInformation)}
            onOpenSubscription={() =>
              navigation.navigate(ROUTES.SubscriptionInformation)
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen
        name={ROUTES.CompanyInformation}
        component={CompanyInformationScreen}
        options={{ title: 'Company information' }}
      />
      <Stack.Screen
        name={ROUTES.SubscriptionInformation}
        component={SubscriptionInformationScreen}
        options={{ title: 'Subscription' }}
      />
    </Stack.Navigator>
  );
}
