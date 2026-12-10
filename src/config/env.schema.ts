import { normalizeApiBaseUrl } from './api-url.ts';

export const publicEnvKeys = [
  'APP_ENV',
  'APP_DISTRIBUTION',
  'API_BASE_URL',
  'CLERK_PUBLISHABLE_KEY',
  'CLERK_FRONTEND_API_URL',
  'API_TIMEOUT_MS',
  'WEB_APP_URL',
  'WEB_WORKSPACE_SETUP_PATH',
  'WEB_SETUP_HANDOFF_ENABLED',
  'SETTINGS_SUPPORT_URL',
  'SETTINGS_PRIVACY_URL',
  'SETTINGS_TERMS_URL',
] as const;

export type PublicEnv = Partial<Record<(typeof publicEnvKeys)[number], string>>;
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

const website = 'https://shopscan-beta.vercel.app';
const workspaceSetupPath = '/app/billing/start';
const defaultTimeout = 15000;
const testKey = /^pk_test_[A-Za-z0-9+/=_-]+$/;
const liveKey = /^pk_live_[A-Za-z0-9+/=_-]+$/;
const base64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeClerkHost(host: string) {
  const value = `${host}$`;
  let encoded = '';
  for (let index = 0; index < value.length; index += 3) {
    const first = value.charCodeAt(index);
    const second = value.charCodeAt(index + 1) || 0;
    const third = value.charCodeAt(index + 2) || 0;
    encoded += base64[first >> 2] + base64[((first & 3) << 4) | (second >> 4)];
    if (index + 1 < value.length) {
      encoded += base64[((second & 15) << 2) | (third >> 6)];
    }
    if (index + 2 < value.length) encoded += base64[third & 63];
  }
  return encoded;
}

export function resolveEnvConfig(build: PublicEnv) {
  const errors: string[] = [];
  const optionalErrors: string[] = [];
  const appEnv = build.APP_ENV;
  const validAppEnv =
    appEnv === 'development' || appEnv === 'staging' || appEnv === 'production';
  const production = appEnv === 'production';
  const play = build.APP_DISTRIBUTION === 'play';
  const playInternal = play && appEnv === 'development';

  if (!validAppEnv) {
    errors.push('APP_ENV must be development, staging or production.');
  }
  if (!play && build.APP_DISTRIBUTION !== 'internal') {
    errors.push('APP_DISTRIBUTION must be internal or play.');
  }
  if (play && !production && !playInternal) {
    errors.push('Play builds require APP_ENV=development or production.');
  }
  if ((production || play) && build.WEB_SETUP_HANDOFF_ENABLED !== 'false') {
    errors.push(
      'Production and Play builds require the website setup handoff to be disabled.',
    );
  }

  const apiBaseUrl = normalizeApiBaseUrl(
    build.API_BASE_URL ?? '',
    production,
  );
  if (!apiBaseUrl) {
    errors.push(
      build.API_BASE_URL
        ? 'API_BASE_URL must be an approved HTTPS API root ending in /api/v1.'
        : 'API_BASE_URL is missing.',
    );
  }

  const clerkKey = build.CLERK_PUBLISHABLE_KEY?.trim() ?? '';
  const keyPattern = production ? liveKey : testKey;
  if (!keyPattern.test(clerkKey)) {
    errors.push(
      clerkKey
        ? `CLERK_PUBLISHABLE_KEY must be a ${
            production ? 'live' : 'test'
          } Clerk publishable key.`
        : 'CLERK_PUBLISHABLE_KEY is missing.',
    );
  }

  if (playInternal) {
    const frontend = build.CLERK_FRONTEND_API_URL?.replace(/\/$/, '') ?? '';
    const host = /^https:\/\/([a-z0-9.-]+)$/i.exec(frontend)?.[1];
    if (!host || !normalizeApiBaseUrl(`${frontend}/api/v1`, true)) {
      errors.push(
        frontend
          ? 'CLERK_FRONTEND_API_URL must be a Clerk HTTPS origin.'
          : 'CLERK_FRONTEND_API_URL is required for Play Internal Testing.',
      );
    } else if (testKey.test(clerkKey)) {
      const expected = encodeClerkHost(host.toLowerCase());
      const encoded = clerkKey.slice('pk_test_'.length).replace(/-/g, '+').replace(/_/g, '/');
      const padded = expected.padEnd(Math.ceil(expected.length / 4) * 4, '=');
      if (encoded !== expected && encoded !== padded) {
        errors.push('CLERK_PUBLISHABLE_KEY does not match CLERK_FRONTEND_API_URL.');
      }
    }
  }

  const timeout = Number(build.API_TIMEOUT_MS || defaultTimeout);
  const validTimeout =
    Number.isSafeInteger(timeout) && timeout > 0 && timeout <= 60_000;
  if (!validTimeout)
    optionalErrors.push('API_TIMEOUT_MS must be an integer from 1 to 60000.');

  const webAppUrl = (build.WEB_APP_URL ?? website).replace(/\/$/, '');
  const validWebAppUrl = Boolean(
    normalizeApiBaseUrl(`${webAppUrl}/api/v1`, production),
  );
  if (build.WEB_APP_URL && !validWebAppUrl) {
    optionalErrors.push('WEB_APP_URL must be an approved HTTPS origin.');
  }

  const validSetupPath =
    (build.WEB_WORKSPACE_SETUP_PATH ?? workspaceSetupPath) ===
    workspaceSetupPath;
  if (build.WEB_WORKSPACE_SETUP_PATH && !validSetupPath) {
    optionalErrors.push(
      'WEB_WORKSPACE_SETUP_PATH must use the workspace setup route.',
    );
  }
  if (
    build.WEB_SETUP_HANDOFF_ENABLED &&
    !['true', 'false'].includes(build.WEB_SETUP_HANDOFF_ENABLED)
  ) {
    optionalErrors.push('WEB_SETUP_HANDOFF_ENABLED must be true or false.');
  }

  const settingsLinks = {
    support: infoUrl(build.SETTINGS_SUPPORT_URL, true),
    privacy: infoUrl(build.SETTINGS_PRIVACY_URL),
    terms: infoUrl(build.SETTINGS_TERMS_URL),
  };
  if (build.SETTINGS_SUPPORT_URL && !settingsLinks.support)
    optionalErrors.push(
      'SETTINGS_SUPPORT_URL must be an informational HTTPS URL or support email link.',
    );
  if (build.SETTINGS_PRIVACY_URL && !settingsLinks.privacy)
    optionalErrors.push(
      'SETTINGS_PRIVACY_URL must be an informational HTTPS URL.',
    );
  if (build.SETTINGS_TERMS_URL && !settingsLinks.terms)
    optionalErrors.push(
      'SETTINGS_TERMS_URL must be an informational HTTPS URL.',
    );

  const config: EnvConfig = {
    appEnv: validAppEnv ? appEnv : 'development',
    distribution: build.APP_DISTRIBUTION === 'internal' ? 'internal' : 'play',
    apiBaseUrl: errors.length ? '' : apiBaseUrl,
    clerkPublishableKey: errors.length ? '' : clerkKey,
    apiTimeoutMs: validTimeout ? timeout : defaultTimeout,
    webAppUrl: validWebAppUrl ? webAppUrl : '',
    webWorkspaceSetupPath: validSetupPath ? workspaceSetupPath : null,
    webSetupHandoffEnabled:
      !errors.length &&
      !play &&
      !production &&
      build.WEB_SETUP_HANDOFF_ENABLED === 'true',
    settingsLinks,
  };
  return { config, errors, optionalErrors };
}

const informationalPath =
  /^https:\/\/[a-z0-9]+(?:[.-][a-z0-9]+)+(?::\d{1,5})?\/[a-z0-9._~/-]+$/i;
const billingPath =
  /(?:^|\/)(?:billing|payment|payments|pricing|plans|subscribe|checkout|purchase|upgrade)(?:\/|\.|$)/i;
const supportMail = /^mailto:[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export function infoUrl(raw: string | undefined, allowEmail = false) {
  const value = raw?.trim();
  if (!value) return undefined;
  if (allowEmail && supportMail.test(value)) return value;
  if (!informationalPath.test(value)) return undefined;
  const path = value.slice(value.indexOf('/', 'https://'.length));
  if (
    billingPath.test(path) ||
    path.split('/').some(segment => segment === '.' || segment === '..')
  ) {
    return undefined;
  }
  return value;
}
