const { jest: jestRuntime } = require('@jest/globals');

jestRuntime.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    APP_ENV: 'development',
    APP_DISTRIBUTION: 'internal',
    API_BASE_URL: 'https://shopscan-beta.vercel.app/api/v1',
    CLERK_PUBLISHABLE_KEY: 'pk_test_fixture',
    WEB_SETUP_HANDOFF_ENABLED: 'false',
  },
}));
