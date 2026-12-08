import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { ChannelDetailsScreen } from '@/features/channels/screens/ChannelDetailsScreen';
import { StoreComparisonScreen } from '@/features/compare/screens/StoreComparisonScreen';
import { StoresLeaderboardScreen } from '@/features/stores/screens/StoresLeaderboardScreen';
import { StoreDetailsScreen } from '@/features/stores/screens/StoreDetailsScreen';
import {
  AppStackHeader,
  featureStackOptions,
} from '../components/AppStackHeader';
import { tabConfig } from '../navigation.config';
import type { StoresStackParamList } from '../navigation.types';
import { ROUTES } from '../routes';

const Stack = createNativeStackNavigator<StoresStackParamList>();

const storesOptions = {
  title: tabConfig.Stores.title,
  header: props => <AppStackHeader {...props} showThemeToggle />,
} satisfies NativeStackNavigationOptions;

export function StoresStack() {
  return (
    <Stack.Navigator screenOptions={featureStackOptions}>
      <Stack.Screen
        name={ROUTES.StoresHome}
        component={StoresLeaderboardScreen}
        options={storesOptions}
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
