import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { ChannelDetailsScreen } from '@/features/channels/screens/ChannelDetailsScreen';
import { StoreComparisonScreen } from '@/features/compare/screens/StoreComparisonScreen';
import { LinksScreen } from '@/features/qr-codes/screens/LinksScreen';
import { StoreDetailsScreen } from '@/features/stores/screens/StoreDetailsScreen';
import {
  AppStackHeader,
  featureStackOptions,
} from '../components/AppStackHeader';
import type { LinksStackParamList } from '../navigation.types';
import { ROUTES } from '../routes';

const Stack = createNativeStackNavigator<LinksStackParamList>();
const linksOptions = {
  title: 'Links & QR Codes',
  header: props => <AppStackHeader {...props} showThemeToggle />,
} satisfies NativeStackNavigationOptions;

export function LinksStack() {
  return (
    <Stack.Navigator screenOptions={featureStackOptions}>
      <Stack.Screen
        name={ROUTES.LinksHome}
        component={LinksScreen}
        options={linksOptions}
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
