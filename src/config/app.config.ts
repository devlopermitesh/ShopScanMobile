import {env} from './env.config';

export const appConfig = {
  name: 'StoreScan',
  env: env.appEnv,
  isDevelopment: env.appEnv === 'development',
} as const;
