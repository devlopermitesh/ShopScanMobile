import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import { ROUTES } from './routes';

export type AuthStackParamList = {
  [ROUTES.Login]: undefined;
  [ROUTES.SignUp]: undefined;
};

export type WorkspaceStackParamList = {
  [ROUTES.WorkspaceSetup]: undefined;
  [ROUTES.SubscriptionRequired]: undefined;
  [ROUTES.PaymentPending]: undefined;
  [ROUTES.PermissionDenied]: undefined;
  [ROUTES.WorkspaceUnavailable]: undefined;
};

export type StoreDetailsParams = {
  storeId: string;
  initialFilters?: AnalyticsFilters;
};
export type ChannelDetailsParams = {
  channel: string;
  initialFilters?: AnalyticsFilters;
};
export type StoreCompareParams = {
  leftStoreId: string;
  rightStoreId: string;
  initialFilters?: AnalyticsFilters;
};

export type DetailStackParamList = {
  [ROUTES.StoreDetails]: StoreDetailsParams;
  [ROUTES.StoreComparison]: StoreCompareParams;
  [ROUTES.ChannelDetails]: ChannelDetailsParams;
};

export type OverviewStackParamList = {
  [ROUTES.OverviewHome]: undefined;
  [ROUTES.StoreDetails]: StoreDetailsParams;
  [ROUTES.StoreComparison]: StoreCompareParams;
  [ROUTES.ChannelDetails]: ChannelDetailsParams;
};
export type StoresStackParamList = {
  [ROUTES.StoresHome]: undefined;
  [ROUTES.StoreDetails]: StoreDetailsParams;
  [ROUTES.StoreComparison]: StoreCompareParams;
  [ROUTES.ChannelDetails]: ChannelDetailsParams;
};
export type LinksStackParamList = DetailStackParamList & {
  [ROUTES.LinksHome]: undefined;
};
export type SettingsStackParamList = {
  [ROUTES.SettingsHome]: undefined;
  [ROUTES.CompanyInformation]: undefined;
  [ROUTES.SubscriptionInformation]: undefined;
};

export type MainTabParamList = {
  [ROUTES.Overview]: NavigatorScreenParams<OverviewStackParamList> | undefined;
  [ROUTES.Stores]: NavigatorScreenParams<StoresStackParamList> | undefined;
  [ROUTES.Links]: NavigatorScreenParams<LinksStackParamList> | undefined;
  [ROUTES.Settings]: NavigatorScreenParams<SettingsStackParamList> | undefined;
};

export type RootStackParamList = {
  [ROUTES.Startup]: undefined;
  [ROUTES.Auth]: NavigatorScreenParams<AuthStackParamList> | undefined;
  [ROUTES.Workspace]:
    | NavigatorScreenParams<WorkspaceStackParamList>
    | undefined;
  [ROUTES.MainTabs]: NavigatorScreenParams<MainTabParamList> | undefined;
};
