import { resolveEnvConfig, type PublicEnv } from '@/config/env.schema';
import { getWorkspaceSetupUrl } from '@/config/web.config';

const development: PublicEnv = {
  APP_ENV: 'development',
  APP_DISTRIBUTION: 'internal',
  API_BASE_URL: 'https://sample.trycloudflare.com/api/v1/',
  CLERK_PUBLISHABLE_KEY: 'pk_test_fixture',
  API_TIMEOUT_MS: '20000',
  WEB_APP_URL: 'https://workspace.example.org',
  WEB_SETUP_HANDOFF_ENABLED: 'true',
};

const production: PublicEnv = {
  APP_ENV: 'production',
  APP_DISTRIBUTION: 'play',
  API_BASE_URL: 'https://api.example.org/api/v1',
  CLERK_PUBLISHABLE_KEY: 'pk_live_fixture',
  WEB_SETUP_HANDOFF_ENABLED: 'false',
};

test('resolves an internal test instance with the existing workspace setup route', () => {
  const { config, errors } = resolveEnvConfig(development);
  expect(errors).toEqual([]);
  expect(config).toMatchObject({
    appEnv: 'development',
    distribution: 'internal',
    apiBaseUrl: 'https://sample.trycloudflare.com/api/v1',
    apiTimeoutMs: 20000,
    clerkPublishableKey: 'pk_test_fixture',
  });
  expect(getWorkspaceSetupUrl(config)).toBe(
    'https://workspace.example.org/app/billing/start',
  );
});

test('resolves production Play configuration with the default timeout and handoff disabled', () => {
  const { config, errors } = resolveEnvConfig(production);
  expect(errors).toEqual([]);
  expect(config).toMatchObject({
    appEnv: 'production',
    distribution: 'play',
    apiTimeoutMs: 15000,
    clerkPublishableKey: 'pk_live_fixture',
    webSetupHandoffEnabled: false,
  });
  expect(getWorkspaceSetupUrl(config)).toBeNull();
});

test('reports missing configuration by field and disables API and Clerk access', () => {
  const { config, errors } = resolveEnvConfig({});
  expect(errors).toEqual(
    expect.arrayContaining([
      expect.stringContaining('APP_ENV'),
      expect.stringContaining('APP_DISTRIBUTION'),
      'API_BASE_URL is missing.',
      'CLERK_PUBLISHABLE_KEY is missing.',
    ]),
  );
  expect(config).toMatchObject({ apiBaseUrl: '', clerkPublishableKey: '' });
});

test.each([
  'http://api.example.org/api/v1',
  'https://api.example.org/api/v1/api/v1',
  'https://api.example.org:65536/api/v1',
  'https://user:password@api.example.org/api/v1',
  'https://api.example.org/api/v1?token=fixture',
  'https://sample.trycloudflare.com/api/v1',
  'https://127.0.0.1/api/v1',
])('rejects an invalid production API root %j', API_BASE_URL => {
  const { config, errors } = resolveEnvConfig({ ...production, API_BASE_URL });
  expect(errors).toEqual([expect.stringContaining('API_BASE_URL')]);
  expect(config.apiBaseUrl).toBe('');
});

test.each([
  [development, 'pk_live_fixture', 'test'],
  [production, 'pk_test_fixture', 'live'],
  [production, 'sk_live_private_fixture', 'live'],
])('requires the matching Clerk publishable key', (build, key, flavor) => {
  const { config, errors } = resolveEnvConfig({
    ...build,
    CLERK_PUBLISHABLE_KEY: key,
  });
  expect(errors).toEqual([
    `CLERK_PUBLISHABLE_KEY must be a ${flavor} Clerk publishable key.`,
  ]);
  expect(config.clerkPublishableKey).toBe('');
});

test('rejects nonproduction Play and enabled setup handoff in production', () => {
  expect(
    resolveEnvConfig({ ...development, APP_DISTRIBUTION: 'play' }).errors,
  ).toContain('Play builds require APP_ENV=production.');
  const result = resolveEnvConfig({
    ...production,
    WEB_SETUP_HANDOFF_ENABLED: 'true',
  });
  expect(result.errors).toContain(
    'Production and Play builds require the website setup handoff to be disabled.',
  );
  expect(getWorkspaceSetupUrl(result.config)).toBeNull();
});

test('keeps the timeout fallback and suppresses unsupported workspace setup paths', () => {
  const { config } = resolveEnvConfig({
    ...development,
    API_TIMEOUT_MS: '60001',
    WEB_WORKSPACE_SETUP_PATH: '/another/path',
  });
  expect(config.apiTimeoutMs).toBe(15000);
  expect(getWorkspaceSetupUrl(config)).toBeNull();
});
