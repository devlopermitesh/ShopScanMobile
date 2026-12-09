import { env, type EnvConfig } from './env.config';
import { infoUrl } from './env.schema';

export function getSettingsLinks(config: EnvConfig = env) {
  return {
    support: infoUrl(config.settingsLinks?.support, true),
    privacy: infoUrl(config.settingsLinks?.privacy),
    terms: infoUrl(config.settingsLinks?.terms),
  };
}
