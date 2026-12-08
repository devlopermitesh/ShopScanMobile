import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { ChannelDetailsScreen } from '@/features/channels/screens/ChannelDetailsScreen';
import { StoreComparisonScreen } from '@/features/compare/screens/StoreComparisonScreen';
import { OverviewScreen } from '@/features/dashboard/screens/OverviewScreen';
import { StoreDetailsScreen } from '@/features/stores/screens/StoreDetailsScreen';
import {
  AppStackHeader,
  featureStackOptions,
} from '../components/AppStackHeader';
import { tabConfig } from '../navigation.config';
import type { OverviewStackParamList } from '../navigation.types';
import { ROUTES } from '../routes';

const Stack = createNativeStackNavigator<OverviewStackParamList>();

const overviewOptions = {
  title: tabConfig.Overview.title,
  header: props => <AppStackHeader {...props} showThemeToggle />,
} satisfies NativeStackNavigationOptions;

export function OverviewStack() {
  return (
    <Stack.Navigator screenOptions={featureStackOptions}>
      <Stack.Screen
        name={ROUTES.OverviewHome}
        component={OverviewScreen}
        options={overviewOptions}
      />
      <Stack.Screen
        name={ROUTES.StoreDetails}
        component={StoreDetailsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name={ROUTES.StoreComparison}
        component={StoreComparisonScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name={ROUTES.ChannelDetails}
        component={ChannelDetailsScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
