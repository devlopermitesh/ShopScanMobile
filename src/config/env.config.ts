import { publicEnvKeys, resolveEnvConfig, type PublicEnv } from './env.schema';

export type { AppEnvironment, EnvConfig } from './env.schema';

function readNativeConfig(): unknown {
  try {
    return require('react-native-config').default;
  } catch {
    return undefined;
  }
}

const nativeConfig = readNativeConfig();
const build: PublicEnv = {};
if (nativeConfig && typeof nativeConfig === 'object') {
  for (const key of publicEnvKeys) {
    if (Object.prototype.hasOwnProperty.call(nativeConfig, key)) {
      const value: unknown = Reflect.get(nativeConfig, key);
      if (typeof value === 'string') build[key] = value;
    }
  }
}

const { config, errors } = resolveEnvConfig(build);
export const env = config;
export const envConfigurationError: string | undefined = nativeConfig
  ? errors[0]
  : 'Native app configuration is unavailable.';
