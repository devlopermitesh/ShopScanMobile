import { normalizeApiBaseUrl } from './api-url';

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface EnvConfig {
  appEnv: AppEnvironment;
  distribution: 'play' | 'internal';
  apiBaseUrl: string;
  clerkPublishableKey: string;
  apiTimeoutMs: number;
  webAppUrl: string;
  webWorkspaceSetupPath: '/app/billing/start' | null;
  webSetupHandoffEnabled: boolean;
  settingsLinks?: { support?: string; privacy?: string; terms?: string };
}

declare const __STORE_SCAN_BUILD_ENV__: Partial<
  Record<
    | 'APP_ENV'
    | 'APP_DISTRIBUTION'
    | 'API_BASE_URL'
    | 'CLERK_PUBLISHABLE_KEY'
    | 'API_TIMEOUT_MS'
    | 'WEB_APP_URL'
    | 'WEB_WORKSPACE_SETUP_PATH'
    | 'WEB_SETUP_HANDOFF_ENABLED'
    | 'SETTINGS_SUPPORT_URL'
    | 'SETTINGS_PRIVACY_URL'
    | 'SETTINGS_TERMS_URL',
    string
  >
>;

const build = __STORE_SCAN_BUILD_ENV__;
const website = 'https://shopscan-beta.vercel.app';
const timeout = Number(build.API_TIMEOUT_MS ?? 15000);
const workspaceSetupPath = '/app/billing/start';
const distribution =
  build.APP_DISTRIBUTION === 'internal' ? 'internal' : 'play';
const production = build.APP_ENV === 'production';
const configurationAllowed =
  __DEV__ || distribution === 'internal' || production;
const clerkKey = build.CLERK_PUBLISHABLE_KEY?.trim() ?? '';

function httpsUrl(value: string): string {
  return /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:\/[a-z0-9/_-]*)?$/i.test(value)
    ? value.replace(/\/+$/, '')
    : '';
}

export const env: EnvConfig = {
  appEnv:
    build.APP_ENV === 'production' || build.APP_ENV === 'staging'
      ? build.APP_ENV
      : 'development',
  distribution,
  apiBaseUrl: configurationAllowed
    ? normalizeApiBaseUrl(
        build.API_BASE_URL ?? (production ? '' : `${website}/api/v1`),
        production,
      )
    : '',
  clerkPublishableKey:
    configurationAllowed && (!production || clerkKey.startsWith('pk_live_'))
      ? clerkKey
      : '',
  apiTimeoutMs:
    Number.isSafeInteger(timeout) && timeout > 0 && timeout <= 60_000
      ? timeout
      : 15000,
  webAppUrl: /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?\/?$/i.test(
    build.WEB_APP_URL ?? website,
  )
    ? httpsUrl(build.WEB_APP_URL ?? website)
    : '',
  webWorkspaceSetupPath:
    (build.WEB_WORKSPACE_SETUP_PATH ?? workspaceSetupPath) ===
    workspaceSetupPath
      ? workspaceSetupPath
      : null,
  webSetupHandoffEnabled: build.WEB_SETUP_HANDOFF_ENABLED === 'true',
  settingsLinks: {
    support: build.SETTINGS_SUPPORT_URL,
    privacy: build.SETTINGS_PRIVACY_URL,
    terms: build.SETTINGS_TERMS_URL,
  },
};
