const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

const publicEnvKeys = [
  'APP_ENV',
  'APP_DISTRIBUTION',
  'API_BASE_URL',
  'CLERK_PUBLISHABLE_KEY',
  'API_TIMEOUT_MS',
  'WEB_APP_URL',
  'WEB_WORKSPACE_SETUP_PATH',
  'WEB_SETUP_HANDOFF_ENABLED',
  'SETTINGS_SUPPORT_URL',
  'SETTINGS_PRIVACY_URL',
  'SETTINGS_TERMS_URL',
];

function inlineBuildEnv({ types }) {
  let localEnv = {};
  if (process.env.NODE_ENV !== 'test') {
    try {
      localEnv = parseEnv(readFileSync(join(__dirname, '.env'), 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
  const config = Object.fromEntries(
    publicEnvKeys.flatMap(key => {
      const value = process.env[key] ?? localEnv[key];
      if (
        key === 'CLERK_PUBLISHABLE_KEY' &&
        value?.trim() &&
        !/^pk_(?:live|test)_[A-Za-z0-9+/=_-]+$/.test(value.trim())
      ) {
        throw new Error('CLERK_PUBLISHABLE_KEY must be a public Clerk key');
      }
      return value === undefined ? [] : [[key, value]];
    }),
  );

  return {
    visitor: {
      ReferencedIdentifier(path) {
        if (path.node.name === '__STORE_SCAN_BUILD_ENV__') {
          path.replaceWith(types.valueToNode(config));
        }
      },
    },
  };
}

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    inlineBuildEnv,
    [
      'module-resolver',
      {
        root: ['./'],
        alias: {
          '@': './src',
        },
        extensions: [
          '.ios.js',
          '.android.js',
          '.js',
          '.jsx',
          '.ts',
          '.tsx',
          '.json',
        ],
      },
    ],
    '@babel/plugin-transform-export-namespace-from',

    'react-native-worklets/plugin',
  ],
};
