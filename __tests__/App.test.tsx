import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import NetInfo, { NetInfoStateType, type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList as MockRootStackParamList } from '@/navigation/navigation.types';
import { FilterChip } from '@/components/ui/FilterChip';
import { MetricCard } from '@/components/analytics/MetricCard';
import { CompareStorePickerRow } from '@/features/compare/components/CompareStorePickerRow';
import { StoreQrHeading } from '@/features/qr-codes/components/StoreQrHeading';
import { SettingsRow } from '@/features/settings/components/SettingsRow';
import { reportHeader } from '@/features/reports/utils/report-csv';
import { useThemeStore } from '@/store/theme.store';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Linking,
  FlatList,
  RefreshControl,
  type AppStateStatus,
} from 'react-native';
import { apiClient } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { SearchInput } from '@/components/ui/SearchInput';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { showAppToast } from '@/components/feedback/AppToast';
import * as envConfig from '@/config/env.config';
import { getWorkspaceSetupUrl, webConfig } from '@/config/web.config';
import { clerkAuth } from '@/features/auth/services/clerk-auth';
import type { AuthSession } from '@/features/auth/types/auth.types';
import { resolveWorkspace } from '@/features/workspace/hooks/resolve-workspace';
import { queryClient } from '@/lib/query/query-client';
import { useFiltersStore } from '@/store/filters.store';
import { queryKeys } from '@/lib/query/query-keys';
import { qrFiles } from '@/lib/native/qr-files';
import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: require('react-native').View,
}));
jest.mock('@gorhom/bottom-sheet', () => ({
  BottomSheetModalProvider: ({ children }: React.PropsWithChildren) => children,
  BottomSheetFlatList: require('react-native').FlatList,
  BottomSheetTextInput: require('react-native').TextInput,
}));
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
  NetInfoStateType: { unknown: 'unknown' },
}));
jest.mock('react-native-date-picker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View };
});
jest.mock('@/components/overlays/AppBottomSheet', () => ({
  AppBottomSheet: ({
    children,
    open,
  }: React.PropsWithChildren<{ open: boolean }>) => (open ? children : null),
}));
jest.mock('@/components/charts/AreaChart', () => ({
  AreaChart: () => null,
}));
jest.mock('@/components/charts/MultiLineChart', () => ({
  MultiLineChart: () => null,
}));
jest.mock('@/components/charts/BarChart', () => ({
  BarChart: () => null,
}));
jest.mock('@/components/charts/DonutChart', () => ({
  DonutChart: ({ centerLabel }: { centerLabel: string }) => {
    const { Text } = require('react-native');
    return <Text>{`Breakdown total ${centerLabel}`}</Text>;
  },
}));
let mockUseRealOverview = false;
let mockRenderFailure = false;
jest.mock('@/features/dashboard/screens/OverviewScreen', () => ({
  OverviewScreen: (
    props: React.ComponentProps<
      typeof import('@/features/dashboard/screens/OverviewScreen').OverviewScreen
    >,
  ) => {
    if (mockRenderFailure) throw new Error('Private render detail');
    if (mockUseRealOverview) {
      const { OverviewScreen } = jest.requireActual<
        typeof import('@/features/dashboard/screens/OverviewScreen')
      >('@/features/dashboard/screens/OverviewScreen');
      return <OverviewScreen {...props} />;
    }
    const { Text } = require('react-native');
    return <Text>Welcome to StoreScan</Text>;
  },
}));
jest.mock('react-native-toast-message', () => () => null);
jest.mock('@/lib/native/qr-files', () => ({
  qrFiles: jest.fn(),
  nativeFileRequestId: jest.fn(() => 'mock-export'),
}));
jest.mock('@/components/feedback/AppToast', () => ({
  AppToast: () => null,
  showAppToast: jest.fn(),
}));
jest.mock('lucide-react-native', () => ({
  LayoutDashboard: () => null,
  ChevronRight: () => null,
  ChevronDown: () => null,
  ChevronUp: () => null,
  Copy: () => null,
  Download: () => null,
  Search: () => null,
  CalendarDays: () => null,
  ScanLine: () => null,
  Layers: () => null,
  Link: () => null,
  Inbox: () => null,
  WifiOff: () => null,
  Camera: () => null,
  Globe: () => null,
  MessageCircle: () => null,
  Star: () => null,
  ThumbsUp: () => null,
  Video: () => null,
  ArrowUpRight: () => null,
  ArrowDownRight: () => null,
  Minus: () => null,
  Store: () => null,
  GitCompare: () => null,
  ArrowLeftRight: () => null,
  QrCode: () => null,
  Settings: () => null,
  ChevronLeft: () => null,
  Sun: () => null,
  Moon: () => null,
  CircleAlert: () => null,
  Building2: () => null,
  CircleHelp: () => null,
  ClipboardList: () => null,
  FileSpreadsheet: () => null,
  FileText: () => null,
  LogOut: () => null,
  Monitor: () => null,
  Shield: () => null,
  User: () => null,
  CircleCheck: () => null,
  Info: () => null,
  Lightbulb: () => null,
  X: () => null,
}));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  default: () => 'light',
  __esModule: true,
}));

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn().mockResolvedValue(undefined),
  isVisible: jest.fn().mockReturnValue(true),
  useHideAnimation: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => {
  const mockReact = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      mockReact.createElement(View, null, children),
    SafeAreaView: ({ children }: { children: React.ReactNode }) =>
      mockReact.createElement(View, null, children),
    SafeAreaInsetsContext: mockReact.createContext({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    }),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 0, height: 0 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    },
  };
});

const mockNavigationRef =
  createNavigationContainerRef<MockRootStackParamList>();

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  );
  return {
    ...actual,
    NavigationContainer: (
      props: React.ComponentProps<
        typeof actual.NavigationContainer<MockRootStackParamList>
      >,
    ) => (
      <actual.NavigationContainer<MockRootStackParamList>
        {...props}
        ref={mockNavigationRef}
      />
    ),
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const { createNavigatorFactory, StackRouter, useNavigationBuilder } =
    jest.requireActual('@react-navigation/native');
  const { View } = require('react-native');
  function MockStackNavigator(props: React.PropsWithChildren) {
    const { state, descriptors, render } = useNavigationBuilder(
      StackRouter,
      props,
    );
    const route = state.routes[state.index];
    const screen = descriptors[route.key];
    const previousRoute = state.routes[state.index - 1];
    const retainedLinks =
      state.routes[0]?.name === 'LinksHome' ? state.routes[0] : undefined;
    return render(
      <>
        {retainedLinks && (
          <View
            key={retainedLinks.key}
            style={{
              display: route.key === retainedLinks.key ? 'flex' : 'none',
            }}
          >
            {descriptors[retainedLinks.key].render()}
          </View>
        )}
        {screen.options.headerShown !== false &&
          screen.options.header?.({
            route,
            navigation: screen.navigation,
            options: screen.options,
            back: previousRoute && { title: previousRoute.name },
          })}
        {route.key !== retainedLinks?.key && screen.render()}
      </>,
    );
  }
  return {
    createNativeStackNavigator: createNavigatorFactory(MockStackNavigator),
  };
});

jest.mock('@react-navigation/bottom-tabs', () => {
  const { createNavigatorFactory, TabRouter, useNavigationBuilder } =
    jest.requireActual('@react-navigation/native');
  function MockTabNavigator({
    tabBar,
    ...props
  }: React.PropsWithChildren<{
    tabBar: (
      props: import('@react-navigation/bottom-tabs').BottomTabBarProps,
    ) => React.ReactNode;
  }>) {
    const { state, descriptors, navigation, render } = useNavigationBuilder(
      TabRouter,
      props,
    );
    const screen = descriptors[state.routes[state.index].key];
    return render(
      <>
        {screen.render()}
        {tabBar({
          state,
          descriptors,
          navigation,
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        })}
      </>,
    );
  }
  return { createBottomTabNavigator: createNavigatorFactory(MockTabNavigator) };
});

jest.mock('@/features/auth/services/clerk-auth', () => ({
  clerkAuth: {
    restore: jest.fn(),
    refreshSession: jest.fn(),
    start: jest.fn(),
    getMemberships: jest.fn(),
    activateOrganization: jest.fn(),
    getFreshToken: jest.fn(),
    signOut: jest.fn(),
    subscribe: jest.fn(),
  },
}));

const auth = jest.mocked(clerkAuth);
const session: AuthSession = {
  id: 'session',
  userId: 'user',
  organizationId: 'org',
};
const permissions = ['reports:read', 'billing:manage'];
const capabilities = {
  limits: { stores: 1 },
  features: { customChannels: false },
};
const entitlements = {
  hasAccess: true,
  status: 'ACTIVE',
  planId: 'plan',
  trialEndsAt: null,
  currentPeriodEnd: '2027-01-01T00:00:00.000Z',
  source: 'RAZORPAY',
  capabilities,
  ...capabilities,
};
const workspace = {
  user: { id: 'user' },
  company: { id: 'company', name: 'Company', timezone: 'Asia/Kolkata' },
  permissions,
  entitlements,
};

describe('App access and navigation', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;
  let active: AuthSession | null;
  let finishSplash: ((result: { finished: boolean }) => void) | undefined;
  let appState: ((state: AppStateStatus) => void) | undefined;
  let sdkSessionChanged: Parameters<typeof clerkAuth.subscribe>[0] | undefined;
  let networkChanged: ((state: NetInfoState) => void) | undefined;
  let get: jest.SpiedFunction<typeof apiClient.get>;

  beforeEach(() => {
    active = null;
    mockUseRealOverview = false;
    mockRenderFailure = false;
    jest.mocked(qrFiles).mockReset();
    finishSplash = undefined;
    auth.restore.mockImplementation(async () => active);
    auth.refreshSession.mockImplementation(async () => active);
    auth.start.mockResolvedValue(false);
    auth.getMemberships.mockResolvedValue({ count: 1, organizationId: 'org' });
    auth.activateOrganization.mockImplementation(async () => {
      active = session;
    });
    auth.getFreshToken.mockResolvedValue('mock-token');
    auth.signOut.mockImplementation(async () => {
      active = null;
    });
    auth.subscribe.mockImplementation(listener => {
      sdkSessionChanged = listener;
      return jest.fn();
    });
    jest.mocked(NetInfo.addEventListener).mockImplementation(listener => {
      networkChanged = listener;
      return jest.fn();
    });
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_event, listener) => {
        appState = listener;
        return { remove: jest.fn() };
      });
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    jest.spyOn(Animated, 'sequence').mockReturnValue({
      start: callback => {
        finishSplash = callback;
      },
      stop: jest.fn(),
      reset: jest.fn(),
    });
    get = jest.spyOn(apiClient, 'get').mockResolvedValue(workspace);
  });

  afterEach(async () => {
    await ReactTestRenderer.act(async () => renderer?.unmount());
    queryClient.clear();
    onlineManager.setOnline(true);
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  function output() {
    const seen = new WeakSet<object>();
    return JSON.stringify(renderer.toJSON(), (_key, value) => {
      if (React.isValidElement(value)) return undefined;
      if (value && typeof value === 'object') {
        if (seen.has(value)) return undefined;
        seen.add(value);
      }
      return value;
    });
  }

  async function mount() {
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
    });
  }

  async function showApp() {
    await mount();
    await ReactTestRenderer.act(async () => finishSplash?.({ finished: true }));
  }

  async function press(name: string, waitForCompletion = true) {
    const action = renderer.root
      .findAllByType(AppButton)
      .find(button => button.props.label === name);
    expect(action).toBeDefined();
    await ReactTestRenderer.act(async () => {
      const pending = action?.props.onPress?.();
      if (waitForCompletion) {
        await pending;
      }
    });
  }

  function tabs() {
    return renderer.root.findAll(
      tab =>
        tab.props.accessibilityRole === 'tab' &&
        typeof tab.props.onPress === 'function',
    );
  }

  async function selectTab(label: string) {
    const tab = tabs().find(item => item.props.accessibilityLabel === label);
    expect(tab).toBeDefined();
    await ReactTestRenderer.act(async () => {
      tab?.props.onPress();
    });
  }

  async function foreground() {
    await ReactTestRenderer.act(async () => {
      appState?.('background');
      appState?.('active');
    });
  }

  function changeNetwork(isConnected: boolean) {
    networkChanged?.({
      type: NetInfoStateType.unknown,
      isConnected,
      isInternetReachable: null,
      details: null,
    });
  }

  test('shows branded splash and then sign in for a signed-out account', async () => {
    await mount();
    expect(output()).toContain('StoreScan loading screen');
    expect(output()).not.toContain('Welcome to StoreScan');
    await ReactTestRenderer.act(async () => finishSplash?.({ finished: true }));
    expect(output()).toContain('Sign in to StoreScan');
    expect(tabs()).toHaveLength(0);
    expect(output()).not.toContain('StoreScan loading screen');
    expect(get).not.toHaveBeenCalled();
  });

  test('shows a configuration error before Clerk or workspace access runs', async () => {
    jest.replaceProperty(
      envConfig,
      'envConfigurationError',
      'CLERK_PUBLISHABLE_KEY is missing.',
    );

    await showApp();

    expect(output()).toContain('StoreScan configuration problem');
    expect(output()).toContain('CLERK_PUBLISHABLE_KEY is missing.');
    expect(auth.restore).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });

  test('signs in, activates the single organization, checks a fresh token, and opens Overview', async () => {
    auth.start.mockImplementation(async () => {
      active = { ...session, organizationId: null };
      return true;
    });
    await showApp();
    await press('Sign in');
    expect(auth.start).toHaveBeenCalledWith('sign-in');
    expect(auth.activateOrganization).toHaveBeenCalledWith('session', 'org');
    expect(auth.getFreshToken).toHaveBeenCalledWith('session', 'org');
    expect(get).toHaveBeenCalledWith(
      '/me',
      expect.objectContaining({ signal: expect.anything() }),
    );
    await expect(get.mock.calls[0][1]?.authTokenProvider?.()).resolves.toBe(
      'mock-token',
    );
    expect(output()).toContain('Welcome to StoreScan');
    expect(mockNavigationRef.canGoBack()).toBe(false);
  });

  test('waits for hosted sign-up verification and then checks for a workspace', async () => {
    let completeVerification: (success: boolean) => void = () => undefined;
    auth.start.mockImplementation(
      () =>
        new Promise(resolve => {
          completeVerification = resolve;
        }),
    );
    auth.getMemberships.mockResolvedValue({ count: 0, organizationId: null });
    await showApp();
    await press('Create an account');
    expect(output()).toContain('Create your account');
    await press('Continue to sign up', false);
    expect(auth.start).toHaveBeenCalledWith('sign-up');
    expect(get).not.toHaveBeenCalled();
    expect(output()).not.toContain('Set up your business workspace');
    await ReactTestRenderer.act(async () => {
      active = session;
      completeVerification(true);
    });
    expect(output()).toContain('Set up your business workspace');
    expect(tabs()).toHaveLength(0);
    expect(output()).not.toContain('Open workspace setup');
  });

  test('opens the existing site and rechecks unfinished setup, new membership, and pending payment', async () => {
    active = { ...session, organizationId: null };
    auth.getMemberships.mockResolvedValue({ count: 0, organizationId: null });
    get.mockResolvedValue({
      ...workspace,
      entitlements: { ...entitlements, status: 'PENDING', hasAccess: false },
    });
    const setupUrl = getWorkspaceSetupUrl({
      ...envConfig.env,
      distribution: 'internal',
      webSetupHandoffEnabled: true,
    });
    const setup = jest.replaceProperty(
      webConfig,
      'workspaceSetupUrl',
      setupUrl,
    );
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    await showApp();
    await press('Open workspace setup');
    expect(open).toHaveBeenCalledWith(
      'https://shopscan-beta.vercel.app/app/billing/start',
    );

    await foreground();
    expect(output()).toContain('Set up your business workspace');
    expect(get).not.toHaveBeenCalled();

    auth.getMemberships.mockResolvedValue({ count: 1, organizationId: 'org' });
    await foreground();
    expect(auth.activateOrganization).toHaveBeenCalledWith('session', 'org');
    expect(output()).toContain('Subscription confirmation pending');
    expect(output()).not.toContain('Welcome to StoreScan');

    get.mockResolvedValue(workspace);
    await press('Check access again');
    expect(auth.getFreshToken).toHaveBeenCalledTimes(2);
    expect(output()).toContain('Welcome to StoreScan');
    setup.restore();
  });

  test.each([
    ['active subscription', entitlements],
    [
      'trial',
      {
        ...entitlements,
        status: 'TRIALING',
        trialEndsAt: '2027-01-01T00:00:00.000Z',
      },
    ],
    ['access code', { ...entitlements, source: 'ACCESS_CODE' }],
  ])(
    'restores an existing session and unlocks Overview with %s',
    async (_label, entitlement) => {
      active = session;
      get.mockResolvedValue({ ...workspace, entitlements: entitlement });
      queryClient.setQueryData(queryKeys.me('user'), {
        ...workspace,
        permissions: [],
      });
      await showApp();
      expect(auth.refreshSession).toHaveBeenCalled();
      expect(get).toHaveBeenCalledTimes(1);
      expect(output()).toContain('Welcome to StoreScan');
    },
  );

  test.each(['NONE', 'EXPIRED'])(
    'keeps Overview protected when the subscription is %s',
    async status => {
      active = session;
      get.mockResolvedValue({
        ...workspace,
        entitlements: { ...entitlements, status, hasAccess: false },
      });
      await showApp();
      expect(output()).toContain('Workspace access unavailable');
      expect(output()).not.toContain('Welcome to StoreScan');
      expect(get).toHaveBeenCalledTimes(1);
    },
  );

  test('handles loss of entitlement after the app returns to the foreground', async () => {
    active = session;
    await showApp();
    expect(output()).toContain('Welcome to StoreScan');
    get.mockResolvedValue({
      ...workspace,
      entitlements: { ...entitlements, status: 'EXPIRED', hasAccess: false },
    });
    await foreground();
    expect(output()).toContain('Workspace access unavailable');
    expect(tabs()).toHaveLength(0);
    expect(output()).not.toContain('Welcome to StoreScan');
  });

  test('fails closed for missing analytics permission and for a different user response', async () => {
    active = session;
    get.mockResolvedValue({ ...workspace, permissions: ['billing:read'] });
    await showApp();
    expect(output()).toContain('Workspace access denied');
    get.mockResolvedValue({ ...workspace, user: { id: 'different-user' } });
    await press('Check access again');
    expect(output()).toContain('Could not check workspace access');
    expect(queryClient.getQueryData(queryKeys.me('user'))).toEqual(
      expect.objectContaining({ user: { id: 'user' } }),
    );
  });

  test('treats a backend 403 as denied and never retries it as a network failure', async () => {
    active = session;
    get.mockRejectedValue(
      new ApiError({ code: 'UNAUTHORIZED', status: 403, message: 'Denied' }),
    );
    await showApp();
    expect(output()).toContain('Workspace access denied');
    expect(tabs()).toHaveLength(0);
    expect(get).toHaveBeenCalledTimes(1);
  });

  test('treats a membership network error as recoverable', async () => {
    active = session;
    auth.getMemberships.mockRejectedValue(new Error('offline'));
    await showApp();
    expect(output()).toContain('Could not check workspace access');
    expect(output()).not.toContain('Set up your business workspace');
    expect(get).not.toHaveBeenCalled();
  });

  test('cancels and clears protected queries on sign-out while preserving other data', async () => {
    active = session;
    await showApp();
    queryClient.setQueryData(queryKeys.stores('user', 'company'), []);
    useFiltersStore.getState().setSelectedChannel('custom_source');
    useFiltersStore.getState().setStoreSearch('Harbor');
    useFiltersStore.getState().setStoreSort('fastest');
    queryClient.setQueryData(
      queryKeys.analytics.overview('user', 'company', {
        range: 'today',
        channel: 'all',
      }),
      {},
    );
    queryClient.setQueryData(queryKeys.channels('user', 'company'), []);
    queryClient.setQueryData(
      queryKeys.analytics.storeDetail('user', 'company', 'harbor', {
        range: 'today',
        channel: 'all',
      }),
      {},
    );
    queryClient.setQueryData(['public'], 'keep');

    await selectTab('Settings');
    await press('Sign out');
    await press('Confirm sign out');

    expect(auth.signOut).toHaveBeenCalled();
    expect(queryClient.getQueriesData({ queryKey: ['workspace'] })).toEqual([]);
    expect(queryClient.getQueryData(['public'])).toBe('keep');
    expect(useFiltersStore.getState()).toMatchObject({
      selectedChannel: 'all',
      storeSearch: '',
      storeSort: 'most',
    });
    expect(mockNavigationRef.canGoBack()).toBe(false);
    expect(output()).toContain('Sign in to StoreScan');
    expect(tabs()).toHaveLength(0);
    expect(output()).not.toContain('Welcome to StoreScan');
  });

  test('reverts to sign-in and removes cached workspace after Clerk ends the active session', async () => {
    active = session;
    await showApp();
    await ReactTestRenderer.act(async () => {
      active = null;
      sdkSessionChanged?.(null);
    });
    expect(output()).toContain('Sign in to StoreScan');
    expect(queryClient.getQueryData(queryKeys.me('user'))).toBeUndefined();
  });

  test('keeps an incomplete sign out locked across an in-process app remount', async () => {
    active = session;
    auth.signOut.mockRejectedValueOnce(new Error('Failed sign out'));
    await showApp();
    await selectTab('Settings');
    await press('Sign out');
    await press('Confirm sign out');
    const failed = output();

    await ReactTestRenderer.act(async () => renderer.unmount());
    await showApp();
    const remounted = output();
    const workspaceChecks = get.mock.calls.filter(([path]) => path === '/me');
    await press('Retry sign out');

    expect(failed).toContain('Sign out incomplete');
    expect(remounted).toContain('Sign out incomplete');
    expect(workspaceChecks).toHaveLength(1);
    expect(tabs()).toHaveLength(0);
    expect(output()).toContain('Sign in to StoreScan');
  });

  test('cancels an in-flight workspace response when the Clerk session ends', async () => {
    active = session;
    await showApp();

    let resolveRequest: (response: unknown) => void = () => undefined;
    let requestSignal: AbortSignal | undefined;
    get.mockImplementationOnce((_path, options) => {
      requestSignal = options?.signal;
      return new Promise<unknown>(resolve => {
        resolveRequest = resolve;
      });
    });

    await foreground();
    expect(requestSignal?.aborted).toBe(false);
    expect(output()).not.toContain('Welcome to StoreScan');
    await ReactTestRenderer.act(async () => {
      active = null;
      sdkSessionChanged?.(null);
    });
    expect(requestSignal?.aborted).toBe(true);
    await ReactTestRenderer.act(async () => {
      resolveRequest(workspace);
    });
    expect(output()).toContain('Sign in to StoreScan');
    expect(queryClient.getQueriesData({ queryKey: ['workspace'] })).toEqual([]);
  });

  test('denies multiple organizations before requesting backend access', async () => {
    active = session;
    auth.getMemberships.mockResolvedValue({ count: 2, organizationId: null });
    await showApp();
    expect(output()).toContain('Workspace access denied');
    expect(auth.activateOrganization).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });

  test('bounds workspace retries for temporary server failures', async () => {
    get.mockRejectedValue(
      new ApiError({ code: 'INTERNAL', status: 503, message: 'Unavailable' }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retryDelay: 0 } },
    });

    try {
      await expect(
        resolveWorkspace(auth, session, client, new AbortController().signal),
      ).rejects.toMatchObject({ status: 503 });
      expect(get).toHaveBeenCalledTimes(3);
    } finally {
      client.clear();
    }
  });

  test('defaults to Overview and provides the four authenticated tabs in order', async () => {
    active = session;
    await showApp();
    expect(tabs().map(tab => tab.props.accessibilityLabel)).toEqual([
      'Overview',
      'Stores',
      'Links',
      'Settings',
    ]);
    expect(
      tabs().find(tab => tab.props.accessibilityState.selected)?.props
        .accessibilityLabel,
    ).toBe('Overview');
    expect(output()).toContain('Welcome to StoreScan');

    await selectTab('Stores');
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('StoresHome');
    await selectTab('Links');
    expect(output()).toContain('Links access unavailable');
    await selectTab('Settings');
    expect(output()).toContain('Company information');
    await selectTab('Overview');
    expect(output()).toContain('Welcome to StoreScan');
    expect(get.mock.calls.filter(([path]) => path === '/me')).toHaveLength(1);
  });

  test('restarts protected navigation at Overview after a Clerk account change', async () => {
    active = session;
    await showApp();
    await selectTab('Stores');
    const detailKey = queryKeys.analytics.storeDetail(
      'user',
      'company',
      'harbor',
      { range: '30d', channel: 'all' },
    );
    queryClient.setQueryData(detailKey, {
      store: { name: 'Old account store' },
    });
    const nextUser = { id: 'second-user' };
    get.mockResolvedValue({ ...workspace, user: nextUser });
    await ReactTestRenderer.act(async () => {
      active = { ...session, id: 'second-session', userId: nextUser.id };
      sdkSessionChanged?.(active.id);
    });
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('OverviewHome');
    expect(queryClient.getQueryData(queryKeys.me('user'))).toBeUndefined();
    expect(queryClient.getQueryData(detailKey)).toBeUndefined();
  });

  test('revalidates a same-session organization change before showing protected screens again', async () => {
    active = session;
    await showApp();
    auth.getMemberships.mockResolvedValueOnce({ count: 0, organizationId: null });
    await ReactTestRenderer.act(async () => {
      active = { ...session, organizationId: null };
      sdkSessionChanged?.(session.id, null);
    });
    expect(tabs()).toHaveLength(0);
    expect(output()).toContain('Set up your business workspace');
    expect(queryClient.getQueriesData({ queryKey: ['workspace'] })).toEqual([]);
  });

  test('updates the theme without signing out or leaving the active tab', async () => {
    active = session;
    await showApp();
    await selectTab('Settings');
    const option = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Dark');
    await ReactTestRenderer.act(async () => option?.props.onPress());
    expect(useThemeStore.getState().preference).toBe('dark');
    expect(
      tabs().find(tab => tab.props.accessibilityState.selected)?.props
        .accessibilityLabel,
    ).toBe('Settings');
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    await ReactTestRenderer.act(async () =>
      useThemeStore.getState().setPreference('system'),
    );
  });

  test.each([true, false])(
    'omits Component Preview from Settings when __DEV__ is %s',
    async developmentMode => {
      const previousDevelopmentMode = Reflect.get(globalThis, '__DEV__');
      Reflect.set(globalThis, '__DEV__', developmentMode);
      try {
        active = session;
        await showApp();
        await selectTab('Settings');
        expect(mockNavigationRef.getCurrentRoute()?.name).toBe('SettingsHome');
        expect(output()).toContain('Company information');
        expect(output()).not.toContain('Component preview');
      } finally {
        Reflect.set(globalThis, '__DEV__', previousDevelopmentMode);
      }
    },
  );

  function channelPayload(key: string, name: string, accent = '#123456') {
    const totals = { rawHits: 50, humanScans: 42 };
    const previous = { rawHits: 25, humanScans: 21 };
    const store = {
      storeId: 'harbor',
      storeName: 'Harbor',
      city: 'Mumbai',
      isActive: true,
      ...totals,
      previous,
      changePct: 100,
      channelMix: [{ channel: key, name, accent, ...totals }],
    };
    return {
      channel: key,
      channelName: name,
      channelAccent: accent,
      period: {
        from: '2026-11-01',
        to: '2026-11-02',
        timezone: 'Asia/Kolkata',
      },
      totals,
      comparison: {
        current: totals,
        previous,
        rawHitChangePct: 100,
        humanScanChangePct: 100,
      },
      bestStore: { storeId: 'harbor', storeName: 'Harbor', humanScans: 42 },
      lowestStore: { storeId: 'harbor', storeName: 'Harbor', humanScans: 42 },
      dailySeries: [{ date: '2026-11-01', ...totals }],
      stores: [store],
    };
  }

  function mockAnalytics() {
    mockUseRealOverview = true;
    active = session;
    const totals = { rawHits: 50, humanScans: 42 };
    const previous = { rawHits: 25, humanScans: 21 };
    const store = { storeId: 'store', storeName: 'Harbor', humanScans: 42 };
    const channel = {
      channel: 'custom_source',
      name: 'Counter card',
      accent: '#123456',
      ...totals,
    };
    const payload = {
      period: {
        from: '2026-11-01',
        to: '2026-11-02',
        timezone: 'Asia/Kolkata',
      },
      totals,
      topStore: store,
      topChannel: { channel: channel.channel, humanScans: 42 },
      comparison: {
        current: totals,
        previous,
        rawHitChangePct: 100,
        humanScanChangePct: 100,
      },
      dailySeries: [{ date: '2026-11-01', ...totals }],
      channelSplit: [channel],
      deviceSplit: [],
      topStores: [
        {
          ...store,
          rawHits: 50,
          city: null,
          isActive: true,
          previous,
          changePct: 100,
          channelMix: [channel],
        },
      ],
    };
    get.mockImplementation(async path => {
      if (path === '/me')
        return { ...workspace, permissions: [...permissions, 'links:read'] };
      if (path === '/channels')
        return {
          items: [
            {
              id: 'channel',
              key: 'custom_source',
              companyId: 'company',
              name: 'Counter card',
              icon: 'generic',
              accent: '#123456',
              defaultDestinationUrl: null,
              archivedAt: null,
            },
          ],
        };
      if (path.startsWith('/analytics/channels/'))
        return channelPayload('custom_source', 'Counter card');
      return payload;
    });
    return payload;
  }

  async function queryUpdates() {
    await ReactTestRenderer.act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 10));
    });
  }

  async function openSetting(title: string) {
    const row = renderer.root
      .findAllByType(SettingsRow)
      .find(item => item.props.title === title);
    expect(row?.props.onPress).toEqual(expect.any(Function));
    await ReactTestRenderer.act(async () => row?.props.onPress());
  }

  test('uses verified workspace and Clerk profile in Settings and safely cancels sign out', async () => {
    active = {
      ...session,
      profile: {
        firstName: 'Harbor',
        lastName: 'Operator',
        email: 'harbor@example.com',
      },
    };
    auth.getMemberships.mockResolvedValue({
      count: 1,
      organizationId: 'org',
      role: 'org:viewer',
    });
    jest.mocked(qrFiles).mockReturnValue({
      canSaveFiles: true,
      versionName: '1.2.3',
      versionCode: '25',
      copyText: jest.fn(),
      fetchFile: jest.fn(),
      cancelFetch: jest.fn(),
      saveFile: jest.fn(),
      cancelSave: jest.fn(),
    });
    await showApp();
    await selectTab('Settings');
    expect(output()).toContain('Harbor Operator');
    expect(output()).toContain('harbor@example.com');
    expect(output()).toContain('Viewer');
    expect(output()).toContain('1.2.3 (25)');
    expect(output()).not.toContain('Export analytics');
    expect(output()).not.toContain('Billing information');
    await openSetting('Company information');
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe(
      'CompanyInformation',
    );
    expect(output()).toContain('Asia/Kolkata');
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    await openSetting('Subscription');
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe(
      'SubscriptionInformation',
    );
    expect(output()).toContain('Workspace access enabled');
    expect(output()).toContain('Store limit');
    expect(output()).not.toContain('Next charge');
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    await press('Sign out');
    expect(output()).toContain('Confirm sign out');
    await press('Cancel');
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('SettingsHome');
    expect(get.mock.calls.filter(([path]) => path === '/me')).toHaveLength(1);
  });

  test('uses the shared file bridge for explicit CSV exports and preserves workspace access for report-only denial', async () => {
    active = session;
    get.mockImplementation(async path => {
      if (path === '/channels') return { items: [] };
      return {
        ...workspace,
        permissions: [...permissions, 'reports:export', 'links:read'],
      };
    });
    const filename = 'storescan-report-2026-11-01-to-2026-12-01.csv';
    const fetchFile = jest
      .fn()
      .mockResolvedValueOnce({ status: 403, contentType: 'application/json' })
      .mockResolvedValueOnce({
        status: 200,
        contentType: 'text/csv',
        contentDisposition: `attachment; filename="${filename}"`,
        body: reportHeader,
      });
    const saveFile = jest.fn().mockResolvedValue(undefined);
    const cancelFetch = jest.fn();
    const cancelSave = jest.fn();
    jest.mocked(qrFiles).mockReturnValue({
      canSaveFiles: true,
      copyText: jest.fn(),
      fetchFile,
      saveFile,
      cancelFetch,
      cancelSave,
    });
    await showApp();
    await selectTab('Settings');
    expect(fetchFile).not.toHaveBeenCalled();
    await openSetting('Export analytics');
    await press('Export CSV');
    expect(output()).toContain(
      'Report export is unavailable for your workspace role.',
    );
    expect(tabs()).toHaveLength(4);
    expect(saveFile).not.toHaveBeenCalled();
    await press('Export CSV');
    expect(saveFile).toHaveBeenCalledWith(
      'mock-export',
      filename,
      'text/csv',
      reportHeader,
    );
    expect(showAppToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Report saved.' }),
    );

    let finishRequest: (error: Error) => void = () => {};
    fetchFile.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          finishRequest = reject;
        }),
    );
    cancelFetch.mockImplementation(() =>
      finishRequest(
        Object.assign(new Error('Cancelled'), { code: 'CANCELLED' }),
      ),
    );
    await openSetting('Export analytics');
    await press('Export CSV', false);
    await queryUpdates();
    await press('Export CSV', false);
    expect(fetchFile).toHaveBeenCalledTimes(3);
    await ReactTestRenderer.act(async () => {
      active = null;
      sdkSessionChanged?.(null);
    });
    await queryUpdates();
    expect(cancelFetch).toHaveBeenCalled();
    expect(cancelSave).toHaveBeenCalledTimes(1);
    expect(cancelSave).toHaveBeenCalledWith('mock-export');
    expect(saveFile).toHaveBeenCalledTimes(1);
    expect(tabs()).toHaveLength(0);
    expect(queryClient.getQueriesData({ queryKey: ['workspace'] })).toEqual([]);
  });

  function mockLinks() {
    active = session;
    const record = {
      id: 'qr_harbor',
      storeId: 'harbor',
      storeName: 'Harbor',
      city: 'Mumbai',
      storeActive: true,
      channelId: 'custom-link-db-id',
      channel: 'counter',
      channelName: 'Counter card',
      channelIcon: 'generic',
      channelAccent: '#123456',
      slug: 'printed-harbor',
      shortUrl: 'https://scan.example.test/r/printed-harbor',
      destinationUrl: 'https://example.com/demo/counter',
      status: 'PAUSED',
      isDemoDestination: true,
    };
    get.mockImplementation(async path => {
      if (path === '/me')
        return { ...workspace, permissions: [...permissions, 'links:read'] };
      if (path === '/channels')
        return {
          items: [
            {
              id: record.channelId,
              companyId: 'company',
              key: record.channel,
              name: record.channelName,
              icon: record.channelIcon,
              accent: record.channelAccent,
              defaultDestinationUrl: null,
              archivedAt: null,
            },
          ],
        };
      if (path.startsWith('/qr-codes?'))
        return { items: path.includes('search=Missing') ? [] : [record] };
      return workspace;
    });
    mockStoreDetail();
    return record;
  }

  test('shows read-only QR groups, filters by channel ID, and keeps Links context after the store drill-down', async () => {
    const record = mockLinks();
    const showsShortLink = () =>
      renderer.root
        .findAllByType(AppText)
        .some(text => text.props.children === record.shortUrl);

    await showApp();
    await selectTab('Links');
    await queryUpdates();
    expect(showsShortLink()).toBe(true);
    expect(output()).toContain('Paused');
    expect(output()).toContain('Demo destination');
    expect(output()).not.toMatch(/Edit link|Create QR|Delete QR/);
    const group = renderer.root.findByType(StoreQrHeading);
    await ReactTestRenderer.act(async () => group.props.onPress());
    expect(renderer.root.findByType(StoreQrHeading).props.expanded).toBe(false);
    expect(showsShortLink()).toBe(false);
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(StoreQrHeading).props.onPress(),
    );
    expect(showsShortLink()).toBe(true);
    const channel = renderer.root
      .findAllByType(FilterChip)
      .find(item => item.props.label === 'Counter card');
    expect(channel).toBeDefined();
    await ReactTestRenderer.act(async () => channel?.props.onPress());
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/qr-codes?limit=200&channelId=custom-link-db-id',
      expect.any(Object),
    );
    await press('View QR');
    expect(output()).toContain('Share link');
    await press('View store analytics');
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreDetails',
      params: { storeId: record.storeId },
    });
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('LinksHome');
    expect(
      renderer.root
        .findAllByType(FilterChip)
        .find(item => item.props.label === 'Counter card')?.props.selected,
    ).toBe(true);
    expect(renderer.root.findByType(StoreQrHeading).props.expanded).toBe(true);
    expect(output()).not.toContain('Share link');
  });

  test('debounces store-name search and clears a QR no-results state', async () => {
    mockLinks();
    await showApp();
    await selectTab('Links');
    await queryUpdates();
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(SearchInput).props.onChangeText('Missing'),
    );
    expect(
      get.mock.calls.some(([path]) => path.includes('search=Missing')),
    ).toBe(false);
    await ReactTestRenderer.act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 375));
    });
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/qr-codes?limit=200&search=Missing',
      expect.any(Object),
    );
    expect(output()).toContain('No matching QR codes');
    await press('Clear filters');
    await queryUpdates();
    expect(output()).toContain('QR codes by store');
  });

  test('shows export success only after saving, handles failure, and cancels work on session invalidation', async () => {
    const record = mockLinks();
    const png = 'iVBORw0KGgoAAAANSUhEUgAAABYAAAAW';
    const fetchFile = jest
      .fn()
      .mockResolvedValue({ status: 200, contentType: 'image/png', body: png });
    const saveFile = jest
      .fn()
      .mockRejectedValueOnce(new Error('Out of space'))
      .mockResolvedValue(undefined);
    const cancelFetch = jest.fn();
    const cancelSave = jest.fn();
    jest.mocked(qrFiles).mockReturnValue({
      canSaveFiles: true,
      copyText: jest.fn().mockResolvedValue(undefined),
      fetchFile,
      saveFile,
      cancelFetch,
      cancelSave,
    });
    await showApp();
    await selectTab('Links');
    await queryUpdates();
    await press('Download');
    await press('Download PNG');
    expect(showAppToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Unable to save the QR code.' }),
    );
    expect(showAppToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ title: 'QR code saved.' }),
    );
    await press('Download PNG');
    expect(saveFile).toHaveBeenLastCalledWith(
      'mock-export',
      'storescan-harbor-counter-card.png',
      'image/png',
      png,
    );
    expect(
      fetchFile.mock.calls.some(([, url]) => url === record.shortUrl),
    ).toBe(false);
    expect(showAppToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'QR code saved.' }),
    );

    let failRequest: (reason: Error) => void = () => {};
    fetchFile.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          failRequest = reject;
        }),
    );
    cancelFetch.mockImplementation(() =>
      failRequest(Object.assign(new Error('Cancelled'), { code: 'CANCELLED' })),
    );
    await press('Download');
    await press('Download PNG', false);
    await queryUpdates();
    await ReactTestRenderer.act(async () => {
      active = null;
      sdkSessionChanged?.(null);
    });
    await queryUpdates();
    expect(cancelFetch).toHaveBeenCalled();
    expect(cancelSave).toHaveBeenCalledTimes(1);
    expect(cancelSave).toHaveBeenCalledWith('mock-export');
    expect(saveFile).toHaveBeenCalledTimes(2);
    expect(output()).not.toContain(record.shortUrl);
    expect(
      queryClient.getQueriesData({
        queryKey: queryKeys.workspace('user', 'company'),
      }),
    ).toEqual([]);
  });

  test('coalesces concurrent analytics and channel token retrieval for the current workspace', async () => {
    mockAnalytics();
    let finishToken: (token: string) => void = () => {};
    auth.getFreshToken
      .mockResolvedValueOnce('workspace.token')
      .mockImplementationOnce(() => new Promise(resolve => {
        finishToken = resolve;
      }));

    await showApp();
    await queryUpdates();
    expect(auth.getFreshToken).toHaveBeenCalledTimes(2);
    expect(get.mock.calls.map(([path]) => path)).toEqual(['/me']);

    await ReactTestRenderer.act(async () => finishToken('protected.token'));
    await queryUpdates();
    expect(get.mock.calls.map(([path]) => path)).toEqual(expect.arrayContaining([
      '/me',
      '/channels',
      '/analytics/overview?range=30d&channel=all',
    ]));
    expect(auth.getFreshToken).toHaveBeenCalledTimes(2);
  });

  test('checks workspace once on reconnect and foreground and discards cache after a permission change', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    const oldKey = queryKeys.channels(session.userId, 'company');
    expect(queryClient.getQueryData(oldKey)).toBeDefined();
    await ReactTestRenderer.act(async () => changeNetwork(false));
    await queryUpdates();
    expect(output()).toContain('Showing the last loaded results.');

    const response = get.getMockImplementation();
    let finishWorkspace: (value: unknown) => void = () => {};
    get.mockClear();
    get.mockImplementation((path, options) =>
      path === '/me'
        ? new Promise(resolve => { finishWorkspace = resolve; })
        : response?.(path, options) ?? Promise.resolve(undefined),
    );
    await ReactTestRenderer.act(async () => changeNetwork(true));
    await foreground();
    expect(get.mock.calls.map(([path]) => path)).toEqual(['/me']);
    expect(tabs()).toHaveLength(0);

    await ReactTestRenderer.act(async () => finishWorkspace(workspace));
    await queryUpdates();
    expect(tabs()).toHaveLength(4);
    expect(queryClient.getQueryData(oldKey)).toBeUndefined();
    expect(get.mock.calls.some(([path]) => path === '/channels')).toBe(false);
  });

  test('keeps a denied QR list local and hides the cached links', async () => {
    mockLinks();
    await showApp();
    await selectTab('Links');
    await queryUpdates();
    expect(output()).toContain('QR codes by store');
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/qr-codes?')) {
        throw new ApiError({ code: 'UNAUTHORIZED', status: 403, message: 'Denied' });
      }
      return response?.(path, options);
    });

    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(RefreshControl).props.onRefresh(),
    );
    await queryUpdates();
    expect(tabs()).toHaveLength(4);
    expect(output()).toContain('Links access unavailable');
    expect(output()).not.toContain('printed-harbor');
    expect(get.mock.calls.filter(([path]) => path === '/me')).toHaveLength(1);
  });

  test('uses a safe render fallback and verifies the workspace again on retry', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    active = session;
    mockRenderFailure = true;
    await showApp();
    expect(output()).toContain('Something went wrong');
    expect(output()).not.toContain('Private render detail');
    expect(tabs()).toHaveLength(0);

    mockRenderFailure = false;
    await press('Try again');
    await ReactTestRenderer.act(async () => finishSplash?.({ finished: true }));
    expect(tabs()).toHaveLength(4);
    expect(get.mock.calls.filter(([path]) => path === '/me')).toHaveLength(2);
  });

  test('renders dashboard data, uses dynamic filters, and View all opens Stores', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('OverviewHome');
    expect(output()).toContain('Total scans');
    expect(output()).toContain('Harbor');
    expect(output()).toContain('Counter card');
    expect(output()).toContain('Breakdown total 42');
    expect(output()).toContain('Top performing stores');

    const chip = renderer.root
      .findAllByType(FilterChip)
      .find(item => item.props.label === 'Counter card');
    await ReactTestRenderer.act(async () => chip?.props.onPress());
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/analytics/overview?range=30d&channel=custom_source',
      expect.any(Object),
    );

    await press('View all');
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('StoresHome');
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/analytics/stores?range=30d&channel=custom_source&sort=most&limit=20',
      expect.any(Object),
    );
  });

  test('opens channel analytics from the Overview top channel', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    const metric = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Top channel');
    await ReactTestRenderer.act(async () => metric?.props.onPress?.());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'ChannelDetails',
      params: {
        channel: 'custom_source',
        initialFilters: { range: '30d', channel: 'all' },
      },
    });
    expect(get).toHaveBeenCalledWith(
      '/analytics/channels/custom_source?range=30d',
      expect.any(Object),
    );
    expect(output()).toContain('Counter card');
    expect(output()).toContain('Most recorded scans');
    expect(output()).toContain('Channel insight');
    expect(output()).toContain('Store performance');
  });

  test('opens channel analytics from a Store Details channel card', async () => {
    mockStores();
    mockStoreDetail('harbor', 'counter');
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await openHarbor();
    expect(output()).toContain('Verified Harbor');
    const card = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Counter card');
    await ReactTestRenderer.act(async () => card?.props.onPress?.());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'ChannelDetails',
      params: {
        channel: 'counter',
        initialFilters: { range: '30d', channel: 'all' },
      },
    });
    expect(get).toHaveBeenCalledWith(
      '/analytics/channels/counter?range=30d',
      expect.any(Object),
    );
    expect(output()).toContain('Counter card');
  });

  test('opens a store from channel analytics with inherited filters', async () => {
    mockAnalytics();
    mockStoreDetail('harbor', 'custom_source');
    const standard = get.getMockImplementation();
    get.mockImplementation(async (path, options) =>
      path === '/channels' ? { items: [] } : standard?.(path, options),
    );
    await showApp();
    await queryUpdates();
    const metric = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Top channel');
    await ReactTestRenderer.act(async () => metric?.props.onPress?.());
    await queryUpdates();
    const card = renderer.root
      .findAllByType(AppCard)
      .find(
        item =>
          item.props.accessibilityHint === 'Opens store analytics' &&
          item.props.accessibilityLabel.includes('Harbor'),
      );
    await ReactTestRenderer.act(async () => card?.props.onPress());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreDetails',
      params: {
        storeId: 'harbor',
        initialFilters: { range: '30d', channel: 'custom_source' },
      },
    });
    expect(get).toHaveBeenCalledWith(
      '/analytics/stores/harbor?range=30d&channel=custom_source',
      expect.any(Object),
    );
    const channelCard = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Store counter');
    expect(channelCard).toBeDefined();
    await ReactTestRenderer.act(async () => channelCard?.props.onPress());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('ChannelDetails');
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('OverviewHome');
  });

  test('switches to another active channel in the same detail route and retains the date range', async () => {
    mockAnalytics();
    const standard = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/analytics/channels/display?'))
        return channelPayload('display', 'Window display');
      if (path === '/channels')
        return {
          items: [
            {
              id: 'display',
              key: 'display',
              companyId: 'company',
              name: 'Window display',
              icon: 'generic',
              accent: '#123456',
              defaultDestinationUrl: null,
              archivedAt: null,
            },
          ],
        };
      return standard?.(path, options);
    });
    await showApp();
    await queryUpdates();
    const metric = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Top channel');
    await ReactTestRenderer.act(async () => metric?.props.onPress());
    await queryUpdates();
    const key = mockNavigationRef.getCurrentRoute()?.key;
    const today = renderer.root
      .findAllByType(FilterChip)
      .find(item => item.props.label === 'Today');
    await ReactTestRenderer.act(async () => today?.props.onPress());
    await queryUpdates();
    const channel = renderer.root
      .findAllByType(FilterChip)
      .find(item => item.props.label === 'Window display');
    expect(channel).toBeDefined();
    await ReactTestRenderer.act(async () => channel?.props.onPress());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      key,
      params: { channel: 'display' },
    });
    expect(get).toHaveBeenCalledWith(
      '/analytics/channels/display?range=today',
      expect.any(Object),
    );
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('OverviewHome');
  });

  test('shows channel unavailable when the channel is missing', async () => {
    mockAnalytics();
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/analytics/channels/'))
        throw new ApiError({
          status: 404,
          code: 'NOT_FOUND',
          message: 'Channel not found',
        });
      return response?.(path, options);
    });
    await showApp();
    await queryUpdates();
    const metric = renderer.root
      .findAllByType(MetricCard)
      .find(item => item.props.label === 'Top channel');
    await ReactTestRenderer.act(async () => metric?.props.onPress?.());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('ChannelDetails');
    expect(output()).toContain('Channel unavailable');
  });

  test('cancels a custom draft and deduplicates pull-to-refresh', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    const custom = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Custom');
    expect(custom).toBeDefined();
    await ReactTestRenderer.act(async () => custom?.props.onPress());
    await press('Cancel');
    expect(useFiltersStore.getState().analyticsRange).toBe('30d');
    expect(
      get.mock.calls.filter(([path]) => path.includes('analytics')),
    ).toHaveLength(1);

    const refresh = renderer.root.findByType(RefreshControl);
    await ReactTestRenderer.act(async () => {
      await Promise.all([refresh.props.onRefresh(), refresh.props.onRefresh()]);
    });
    expect(
      get.mock.calls.filter(([path]) => path.includes('analytics')),
    ).toHaveLength(2);
    expect(
      get.mock.calls.filter(([path]) => path === '/channels'),
    ).toHaveLength(2);
  });

  test('cancels an obsolete filter request and keeps the currently selected range visible', async () => {
    const payload = mockAnalytics();
    const response = get.getMockImplementation();
    let resolvePrevious: (response: unknown) => void = () => undefined;
    let previousSignal: AbortSignal | undefined;
    get.mockImplementation((path, options) => {
      if (path.includes('range=today')) {
        previousSignal = options?.signal;
        return new Promise<unknown>(resolve => {
          resolvePrevious = resolve;
        });
      }
      return response?.(path, options) ?? Promise.resolve(payload);
    });

    await showApp();
    await queryUpdates();
    const selectRange = async (label: string) => {
      const chip = renderer.root
        .findAllByType(FilterChip)
        .find(item => item.props.label === label);
      await ReactTestRenderer.act(async () => chip?.props.onPress());
      await queryUpdates();
    };
    await selectRange('Today');
    expect(output()).toContain('Loading overview analytics');
    expect(output()).not.toContain('Breakdown total 42');
    await selectRange('7 days');
    expect(previousSignal?.aborted).toBe(true);
    await ReactTestRenderer.act(async () =>
      resolvePrevious({
        ...payload,
        topStore: {
          storeId: 'different',
          storeName: 'Obsolete store',
          humanScans: 42,
        },
      }),
    );
    expect(output()).not.toContain('Obsolete store');
    expect(output()).toContain('Breakdown total 42');
  });

  test('delegates protected analytics denial to the M4 gate and clears dashboard data', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    expect(output()).toContain('Harbor');
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.includes('analytics'))
        throw new ApiError({
          code: 'SUBSCRIPTION_REQUIRED',
          status: 402,
          message: 'Denied',
        });
      return response?.(path, options);
    });
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(RefreshControl).props.onRefresh(),
    );
    await queryUpdates();
    expect(output()).toContain('Workspace access unavailable');
    expect(output()).not.toContain('Harbor');
    expect(tabs()).toHaveLength(0);
    expect(
      queryClient.getQueriesData({
        queryKey: queryKeys.analytics.root('user', 'company'),
      }),
    ).toEqual([]);
  });

  test('commits custom dates only on Apply and displays an accurate zero state', async () => {
    const payload = mockAnalytics();
    const response = get.getMockImplementation();
    const empty = { rawHits: 0, humanScans: 0 };
    get.mockImplementation(async (path, options) =>
      path.includes('range=custom')
        ? {
            ...payload,
            totals: empty,
            topStore: null,
            topChannel: null,
            dailySeries: [],
            channelSplit: [],
            topStores: [],
            comparison: {
              current: empty,
              previous: empty,
              rawHitChangePct: 0,
              humanScanChangePct: 0,
            },
          }
        : response?.(path, options),
    );
    await showApp();
    await queryUpdates();
    const custom = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Custom');
    await ReactTestRenderer.act(async () => custom?.props.onPress());
    expect(get.mock.calls.some(([path]) => path.includes('range=custom'))).toBe(
      false,
    );
    await press('Apply');
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      expect.stringMatching(
        /range=custom&channel=all&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/,
      ),
      expect.any(Object),
    );
    expect(output()).toContain('No scans recorded for this range');
    expect(output()).toContain('Breakdown total 0');
    expect(output()).toContain('No stores recorded scans in this period.');
    await press('Reset filters');
    expect(useFiltersStore.getState().analyticsRange).toBe('30d');
  });

  test('labels cached results offline and recovers from a malformed server response', async () => {
    mockAnalytics();
    await showApp();
    await queryUpdates();
    await ReactTestRenderer.act(async () => onlineManager.setOnline(false));
    await queryUpdates();
    expect(output()).toContain('Showing the last loaded results.');
    expect(output()).toContain('Harbor');
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) =>
      path.includes('range=today')
        ? { malformed: true }
        : response?.(path, options),
    );
    await ReactTestRenderer.act(async () => onlineManager.setOnline(true));
    const today = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Today');
    await ReactTestRenderer.act(async () => today?.props.onPress());
    await queryUpdates();
    expect(output()).toContain('Could not load overview');
    expect(output()).toContain('The server returned an unreadable overview.');
    expect(output()).not.toContain('Harbor');
  });

  function mockStores() {
    active = session;
    const row = {
      storeId: 'harbor',
      storeName: 'Harbor',
      city: 'Mumbai',
      isActive: true,
      humanScans: 14,
      rawHits: 20,
      changePct: 40,
      previous: { humanScans: 10, rawHits: 16 },
      channelMix: [
        {
          channel: 'counter',
          name: 'Counter card',
          accent: '#123456',
          humanScans: 14,
          rawHits: 20,
        },
      ],
    };
    get.mockImplementation(async path => {
      if (path === '/me')
        return { ...workspace, permissions: [...permissions, 'links:read'] };
      if (path === '/channels')
        return {
          items: [
            {
              id: 'custom',
              companyId: 'company',
              key: 'counter',
              name: 'Counter card',
              icon: 'generic',
              accent: '#123456',
              defaultDestinationUrl: null,
              archivedAt: null,
            },
          ],
        };
      if (path.startsWith('/analytics/channels/'))
        return channelPayload('counter', 'Counter card');
      if (path.includes('search=')) return { items: [], nextCursor: null };
      if (path.includes('cursor='))
        return {
          items: [
            {
              ...row,
              storeId: 'dock',
              storeName: 'Dock',
              humanScans: 0,
              rawHits: 0,
              changePct: -100,
              channelMix: [],
            },
          ],
          nextCursor: null,
        };
      return { items: [row], nextCursor: 'next-page' };
    });
    return row;
  }

  function mockStoreDetail(
    id = 'harbor',
    channel = 'counter',
    zeroScans = false,
  ) {
    const totals = { rawHits: 15, humanScans: 12 };
    const previous = { rawHits: 8, humanScans: 6 };
    const day = { date: '2026-11-01', ...totals };
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (!path.startsWith(`/analytics/stores/${id}?`))
        return response?.(path, options);
      const payload = {
        store: {
          id,
          name: 'Verified Harbor',
          city: 'Mumbai',
          isActive: false,
          deletedAt: null,
        },
        period: { from: day.date, to: '2026-11-02', timezone: 'Asia/Kolkata' },
        totals,
        comparison: {
          current: totals,
          previous,
          rawHitChangePct: 87.5,
          humanScanChangePct: 100,
        },
        rank: 3,
        dailySeries: [day],
        channels: [{ channel, name: 'Store counter', ...totals }],
        channelTrends: [{ channel, scans: [day], changePct: 100 }],
        byHour: [{ hour: 8, ...totals }],
        deviceSplit: [{ deviceType: 'MOBILE', ...totals }],
      };
      if (!zeroScans) return payload;
      const zero = { rawHits: 0, humanScans: 0 };
      return {
        ...payload,
        totals: zero,
        comparison: {
          current: zero,
          previous: zero,
          rawHitChangePct: 0,
          humanScanChangePct: 0,
        },
        rank: null,
        dailySeries: [],
        channels: [],
        channelTrends: [],
        byHour: [],
        deviceSplit: [],
      };
    });
  }

  async function openHarbor() {
    const card = renderer.root
      .findAllByType(AppCard)
      .find(
        item =>
          item.props.accessibilityHint === 'Opens store analytics' &&
          item.props.accessibilityLabel.includes('Harbor'),
      );
    expect(card).toBeDefined();
    await ReactTestRenderer.act(async () => card?.props.onPress());
    await queryUpdates();
  }

  test('opens a leaderboard store with inherited filters and keeps its loaded pages on Back', async () => {
    mockStores();
    mockStoreDetail();
    await showApp();
    await ReactTestRenderer.act(async () => {
      useFiltersStore.getState().setAnalyticsRange('7d');
      useFiltersStore.getState().setSelectedChannel('counter');
    });
    await selectTab('Stores');
    await queryUpdates();
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(FlatList).props.onEndReached(),
    );
    await queryUpdates();
    expect(output()).toContain('Dock');
    await openHarbor();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreDetails',
      params: {
        storeId: 'harbor',
        initialFilters: { range: '7d', channel: 'counter' },
      },
    });
    expect(output()).toContain('Verified Harbor');
    expect(output()).toContain('12 scans');
    expect(output()).toContain('#3');
    expect(output()).toContain('Inactive store');
    expect(output()).toContain('Channels over time');
    expect(output()).toContain('Scans by time of day');
    expect(output()).toContain('Device breakdown');
    expect(get).toHaveBeenCalledWith(
      '/analytics/stores/harbor?range=7d&channel=counter',
      expect.any(Object),
    );

    const today = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Today');
    await ReactTestRenderer.act(async () => today?.props.onPress());
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/analytics/stores/harbor?range=today&channel=counter',
      expect.any(Object),
    );
    expect(useFiltersStore.getState()).toMatchObject({
      analyticsRange: '7d',
      selectedChannel: 'counter',
    });
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('StoresHome');
    expect(output()).toContain('Dock');
    await openHarbor();
    expect(output()).toContain('Verified Harbor');
    expect(
      get.mock.calls.filter(
        ([path]) =>
          path === '/analytics/stores/harbor?range=7d&channel=counter',
      ),
    ).toHaveLength(1);
  });

  test('opens an Overview top store, refreshes it and preserves cached results offline', async () => {
    mockAnalytics();
    mockStoreDetail('store', 'custom_source');
    await showApp();
    await queryUpdates();
    const channel = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Counter card');
    await ReactTestRenderer.act(async () => channel?.props.onPress());
    await queryUpdates();
    await openHarbor();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreDetails',
      params: {
        storeId: 'store',
        initialFilters: { range: '30d', channel: 'custom_source' },
      },
    });
    const compare = renderer.root
      .findAllByType(AppButton)
      .find(button => button.props.label === 'Compare with another store');
    expect(compare?.props.disabled).toBe(false);
    expect(compare?.props.onPress).toBeDefined();
    const refresh = renderer.root.findByType(RefreshControl);
    await ReactTestRenderer.act(async () => {
      await Promise.all([refresh.props.onRefresh(), refresh.props.onRefresh()]);
    });
    await queryUpdates();
    expect(
      get.mock.calls.filter(
        ([path]) =>
          path === '/analytics/stores/store?range=30d&channel=custom_source',
      ),
    ).toHaveLength(2);
    await ReactTestRenderer.act(async () => onlineManager.setOnline(false));
    expect(output()).toContain('Showing the last loaded store analytics');
    expect(output()).toContain('Verified Harbor');
    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('OverviewHome');
    expect(useFiltersStore.getState().selectedChannel).toBe('custom_source');
  });

  test('hides previously verified store data when a refresh returns the generic resource error', async () => {
    mockStores();
    mockStoreDetail();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await openHarbor();
    expect(output()).toContain('Verified Harbor');
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/analytics/stores/harbor?'))
        throw new ApiError({
          status: 404,
          code: 'NOT_FOUND',
          message: 'Details are private',
        });
      return response?.(path, options);
    });
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(RefreshControl).props.onRefresh(),
    );
    await queryUpdates();
    expect(output()).toContain('Store unavailable');
    expect(output()).not.toContain('Details are private');
    expect(output()).not.toContain('Verified Harbor');
    expect(tabs()).toHaveLength(4);
    await press('Go back');
    expect(mockNavigationRef.getCurrentRoute()?.name).toBe('StoresHome');
  });

  test('compares two stores with inherited filters, ordered pairs and drill-down', async () => {
    mockStores();
    mockStoreDetail();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await openHarbor();
    const base = get.getMockImplementation();
    const totals = { rawHits: 15, humanScans: 12 };
    const otherTotals = { rawHits: 9, humanScans: 8 };
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/stores?')) {
        return {
          items: [
            {
              id: 'harbor',
              companyId: 'company',
              name: 'Verified Harbor',
              city: 'Mumbai',
              isActive: false,
            },
            {
              id: 'dock',
              companyId: 'company',
              name: 'Dock',
              city: 'Pune',
              isActive: true,
            },
          ],
          nextCursor: null,
        };
      }
      if (path.startsWith('/analytics/compare?')) {
        const url = new URL(path, 'https://storescan.test');
        const left = url.searchParams.get('left') ?? '';
        const right = url.searchParams.get('right') ?? '';
        const names: Record<string, string> = {
          harbor: 'Verified Harbor',
          dock: 'Dock',
        };
        return {
          period: {
            from: '2026-11-01',
            to: '2026-11-02',
            timezone: 'Asia/Kolkata',
          },
          left: {
            storeId: left,
            storeName: names[left],
            totals: left === 'harbor' ? totals : otherTotals,
          },
          right: {
            storeId: right,
            storeName: names[right],
            totals: right === 'harbor' ? totals : otherTotals,
          },
          breakdown: [
            {
              channel: 'counter',
              left: left === 'harbor' ? totals : otherTotals,
              right: right === 'harbor' ? totals : otherTotals,
            },
          ],
        };
      }
      return base?.(path, options);
    });

    await press('Compare with another store');
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/stores?sort=name&limit=20',
      expect.any(Object),
    );
    const row = renderer.root
      .findAllByType(CompareStorePickerRow)
      .find(item => item.props.store.id === 'dock');
    expect(row).toBeDefined();
    await ReactTestRenderer.act(async () =>
      row?.props.onSelect(row.props.store),
    );
    await queryUpdates();
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreComparison',
      params: {
        leftStoreId: 'harbor',
        rightStoreId: 'dock',
        initialFilters: { range: '30d', channel: 'all' },
      },
    });
    expect(get).toHaveBeenCalledWith(
      '/analytics/compare?left=harbor&right=dock&range=30d&channel=all',
      expect.any(Object),
    );
    expect(output()).toContain('Verified Harbor vs Dock');
    expect(output()).toContain('Comparison insight');
    expect(output()).toContain('Channel-wise comparison');

    await press('Swap stores');
    await queryUpdates();
    await queryUpdates();
    expect(get).toHaveBeenCalledWith(
      '/analytics/compare?left=dock&right=harbor&range=30d&channel=all',
      expect.any(Object),
    );
    expect(output()).toContain('Dock vs Verified Harbor');

    const metric = renderer.root
      .findAllByType(MetricCard)
      .find(card => card.props.description === 'Verified Harbor');
    await ReactTestRenderer.act(async () => metric?.props.onPress());
    await queryUpdates();
    expect(mockNavigationRef.getCurrentRoute()).toMatchObject({
      name: 'StoreDetails',
      params: {
        storeId: 'harbor',
        initialFilters: { range: '30d', channel: 'all' },
      },
    });

    await ReactTestRenderer.act(async () => mockNavigationRef.goBack());
    const live = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (
        path.startsWith('/analytics/compare?') &&
        path.includes('range=today')
      ) {
        const url = new URL(path, 'https://storescan.test');
        const store = (side: 'left' | 'right') => {
          const id = url.searchParams.get(side);
          return id === 'dock'
            ? {
                storeId: 'dock',
                storeName: 'Dock',
                totals: { rawHits: 3, humanScans: 0 },
              }
            : {
                storeId: 'harbor',
                storeName: 'Verified Harbor',
                totals: { rawHits: 2, humanScans: 0 },
              };
        };
        const left = store('left');
        const right = store('right');
        return {
          period: {
            from: '2026-11-01',
            to: '2026-11-02',
            timezone: 'Asia/Kolkata',
          },
          left,
          right,
          breakdown: [
            { channel: 'counter', left: left.totals, right: right.totals },
          ],
        };
      }
      return live?.(path, options);
    });
    const today = renderer.root
      .findAllByType(FilterChip)
      .find(item => item.props.label === 'Today');
    await ReactTestRenderer.act(async () => today?.props.onPress());
    await queryUpdates();
    expect(output()).toContain('No scans in this period');
    const counts = renderer.root
      .findAllByType(MetricCard)
      .map(item => [item.props.label, item.props.value]);
    expect(counts).toEqual(
      expect.arrayContaining([
        ['Human scans', '0'],
        ['Human scans', '0'],
        ['Raw hits', '3'],
        ['Raw hits', '2'],
      ]),
    );
  });

  test('sends store picker subscription denial to the workspace gate and clears cached stores', async () => {
    mockStores();
    mockStoreDetail();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await openHarbor();
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/stores?'))
        throw new ApiError({
          status: 402,
          code: 'SUBSCRIPTION_REQUIRED',
          message: 'Denied',
        });
      return response?.(path, options);
    });
    await press('Compare with another store');
    await queryUpdates();
    expect(tabs()).toHaveLength(0);
    expect(output()).toContain('Workspace access unavailable');
    expect(output()).not.toContain('Verified Harbor');
    expect(
      queryClient.getQueriesData({
        queryKey: queryKeys.workspace('user', 'company'),
      }),
    ).toEqual([]);
  });

  test('keeps verified identity and zero counts when a store has no channel or trend observations', async () => {
    mockStores();
    mockStoreDetail('harbor', 'counter', true);
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await openHarbor();
    expect(output()).toContain('Verified Harbor');
    expect(output()).toContain('0 scans');
    expect(output()).toContain('No scans in this period');
    expect(output()).toContain('Daily trend is unavailable');
    expect(output()).toContain('Hourly scan data is unavailable');
    expect(output()).toContain('Device analytics are unavailable');
    const counter = renderer.root
      .findAllByType(FilterChip)
      .find(chip => chip.props.label === 'Counter card');
    await ReactTestRenderer.act(async () => counter?.props.onPress());
    await queryUpdates();
    expect(output()).toContain('No scans for the selected channel');
    expect(useFiltersStore.getState().selectedChannel).toBe('all');
    await press('Reset filters');
    expect(output()).toContain('No scans in this period');
  });

  test.each([401, 402, 403])(
    'hands store analytics HTTP %s to workspace access and clears protected data',
    async status => {
      mockStores();
      mockStoreDetail();
      await showApp();
      await selectTab('Stores');
      await queryUpdates();
      await openHarbor();
      const response = get.getMockImplementation();
      get.mockImplementation(async (path, options) => {
        if (path.startsWith('/analytics/stores/harbor?')) {
          if (status === 401) active = null;
          throw new ApiError({
            status,
            code: 'UNAUTHORIZED',
            message: 'Denied',
          });
        }
        return response?.(path, options);
      });
      await ReactTestRenderer.act(async () =>
        renderer.root.findByType(RefreshControl).props.onRefresh(),
      );
      await queryUpdates();
      expect(tabs()).toHaveLength(0);
      expect(output()).not.toContain('Verified Harbor');
      expect(
        queryClient.getQueriesData({
          queryKey: queryKeys.analytics.root('user', 'company'),
        }),
      ).toEqual([]);
    },
  );

  test('renders ordered store cards and deduplicates repeated pagination events', async () => {
    mockStores();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    expect(output()).toContain('Harbor');
    expect(output()).toContain('Mumbai');
    expect(output()).toContain('Counter card');
    expect(output()).toContain('Result position 1');

    const list = renderer.root.findByType(FlatList);
    await ReactTestRenderer.act(async () => {
      await Promise.all([list.props.onEndReached(), list.props.onEndReached()]);
    });
    await queryUpdates();
    expect(
      get.mock.calls.filter(([path]) => path.includes('cursor=next-page')),
    ).toHaveLength(1);
    expect(output()).toContain('Dock');
    expect(output()).toContain('0 scans');
    expect(output()).toContain('Channel breakdown unavailable');
    expect(output()).toContain('Result position 2');
  });

  test('debounces backend search, clears search, and retains the server sort across tabs', async () => {
    mockStores();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    const input = renderer.root.findByType(SearchInput);
    await ReactTestRenderer.act(async () =>
      input.props.onChangeText('  old  '),
    );
    await ReactTestRenderer.act(async () =>
      input.props.onChangeText('  city  '),
    );
    expect(get.mock.calls.some(([path]) => path.includes('search='))).toBe(
      false,
    );
    await ReactTestRenderer.act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 370));
    });
    await queryUpdates();
    expect(get.mock.calls.filter(([path]) => path.includes('search='))).toEqual(
      [
        [
          '/analytics/stores?range=30d&channel=all&search=city&sort=most&limit=20',
          expect.any(Object),
        ],
      ],
    );
    expect(output()).toContain('No matching stores');
    await press('Clear search');
    await queryUpdates();
    expect(output()).toContain('Harbor');

    await press('Sort: Most scans');
    await press('Least scans');
    await queryUpdates();
    expect(get.mock.calls.some(([path]) => path.includes('sort=least'))).toBe(
      true,
    );
    await selectTab('Overview');
    await selectTab('Stores');
    expect(output()).toContain('Sort: Least scans');
  });

  test('cancels a committed Stores search when the next draft supersedes it', async () => {
    const oldRow = mockStores();
    const response = get.getMockImplementation();
    let finishPrevious: (value: unknown) => void = () => undefined;
    let previousSignal: AbortSignal | undefined;
    get.mockImplementation((path, options) => {
      if (path.includes('search=older')) {
        previousSignal = options?.signal;
        return new Promise<unknown>(resolve => {
          finishPrevious = resolve;
        });
      }
      return (
        response?.(path, options) ??
        Promise.resolve({ items: [], nextCursor: null })
      );
    });
    await showApp();
    await selectTab('Stores');
    await queryUpdates();

    const search = (value: string) =>
      ReactTestRenderer.act(async () =>
        renderer.root.findByType(SearchInput).props.onChangeText(value),
      );
    const waitForSearch = () =>
      ReactTestRenderer.act(async () => {
        await new Promise<void>(resolve => setTimeout(resolve, 370));
      });
    await search('older');
    await waitForSearch();
    expect(previousSignal?.aborted).toBe(false);
    await search('newer');
    expect(previousSignal?.aborted).toBe(true);
    await ReactTestRenderer.act(async () =>
      finishPrevious({
        items: [{ ...oldRow, storeName: 'Obsolete match' }],
        nextCursor: null,
      }),
    );
    await waitForSearch();
    await queryUpdates();
    expect(output()).toContain('No matching stores');
    expect(output()).not.toContain('Obsolete match');
  });

  test('handles store pagination failure while keeping valid rows and refreshes the leaderboard', async () => {
    mockStores();
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.includes('cursor='))
        throw new ApiError({
          code: 'BAD_REQUEST',
          status: 400,
          message: 'Invalid cursor',
        });
      return response?.(path, options);
    });
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    await ReactTestRenderer.act(async () =>
      renderer.root.findByType(FlatList).props.onEndReached(),
    );
    await queryUpdates();
    expect(output()).toContain('Could not load more stores.');
    expect(output()).toContain('Harbor');
    await press('Reload leaderboard');
    await queryUpdates();
    expect(
      get.mock.calls.filter(
        ([path]) =>
          path.startsWith('/analytics/stores?') && !path.includes('cursor='),
      ),
    ).toHaveLength(2);
  });

  test('removes cached store rows when the backend revokes workspace access', async () => {
    mockStores();
    await showApp();
    await selectTab('Stores');
    await queryUpdates();
    expect(output()).toContain('Harbor');
    const response = get.getMockImplementation();
    get.mockImplementation(async (path, options) => {
      if (path.startsWith('/analytics/stores?'))
        throw new ApiError({
          code: 'SUBSCRIPTION_REQUIRED',
          status: 402,
          message: 'Denied',
        });
      return response?.(path, options);
    });
    const refresh = renderer.root.findByType(RefreshControl);
    await ReactTestRenderer.act(async () => refresh.props.onRefresh());
    await queryUpdates();
    expect(output()).toContain('Workspace access unavailable');
    expect(output()).not.toContain('Harbor');
    expect(
      queryClient.getQueriesData({
        queryKey: queryKeys.analytics.root('user', 'company'),
      }),
    ).toEqual([]);
  });

  test('keeps Play setup disabled even when the handoff flag is true', async () => {
    expect(
      getWorkspaceSetupUrl({
        ...envConfig.env,
        distribution: 'play',
        webSetupHandoffEnabled: true,
      }),
    ).toBeNull();
    await showApp();
  });
});
