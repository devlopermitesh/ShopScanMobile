import React from 'react';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { AppTabBar } from './components/AppTabBar';
import { tabConfig } from './navigation.config';
import type { MainTabParamList } from './navigation.types';
import { ROUTES } from './routes';
import { LinksStack } from './stacks/LinksStack';
import { OverviewStack } from './stacks/OverviewStack';
import { SettingsStack } from './stacks/SettingsStack';
import { StoresStack } from './stacks/StoresStack';

const Tab = createBottomTabNavigator<MainTabParamList>();

const renderTabBar = (props: BottomTabBarProps) => <AppTabBar {...props} />;

function tabScreenOptions({
  route,
}: {
  route: { name: keyof MainTabParamList };
}): BottomTabNavigationOptions {
  const { title, Icon } = tabConfig[route.name];
  return {
    title,
    headerShown: false,
    lazy: true,
    tabBarIcon: ({ size, color }) => <Icon size={size} color={color} />,
  };
}

export function MainTabNavigator({ onSignOut }: { onSignOut: () => void }) {
  return (
    <Tab.Navigator
      initialRouteName={ROUTES.Overview}
      backBehavior="initialRoute"
      tabBar={renderTabBar}
      screenOptions={tabScreenOptions}
    >
      <Tab.Screen name={ROUTES.Overview} component={OverviewStack} />
      <Tab.Screen name={ROUTES.Stores} component={StoresStack} />
      <Tab.Screen name={ROUTES.Links} component={LinksStack} />
      <Tab.Screen name={ROUTES.Settings}>
        {() => <SettingsStack onSignOut={onSignOut} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
