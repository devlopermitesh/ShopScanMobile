import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { LayoutDashboard, QrCode, Settings, Store } from 'lucide-react-native';
import type { MainTabParamList } from './navigation.types';
import { ROUTES } from './routes';

export const accessStackOptions = {
  headerShown: false,
  animation: 'fade',
} satisfies NativeStackNavigationOptions;

export const tabConfig = {
  [ROUTES.Overview]: { title: 'Overview', Icon: LayoutDashboard },
  [ROUTES.Stores]: { title: 'Stores', Icon: Store },
  [ROUTES.Links]: { title: 'Links', Icon: QrCode },
  [ROUTES.Settings]: { title: 'Settings', Icon: Settings },
} satisfies Record<
  keyof MainTabParamList,
  { title: string; Icon: typeof Store }
>;
