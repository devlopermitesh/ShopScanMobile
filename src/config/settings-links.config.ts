import { env, type EnvConfig } from './env.config';

const informationalPath =
  /^https:\/\/[a-z0-9]+(?:[.-][a-z0-9]+)+(?::\d{1,5})?\/[a-z0-9._~/-]+$/i;
const billingPath =
  /(?:^|\/)(?:billing|payment|payments|pricing|plans|subscribe|checkout|purchase|upgrade)(?:\/|\.|$)/i;
const supportMail = /^mailto:[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function infoUrl(raw: string | undefined, allowEmail = false) {
  const value = raw?.trim();
  if (!value) return undefined;
  if (allowEmail && supportMail.test(value)) return value;
  if (!informationalPath.test(value)) return undefined;
  const path = value.slice(value.indexOf('/', 'https://'.length));
  if (
    billingPath.test(path) ||
    path.split('/').some(segment => segment === '.' || segment === '..')
  )
    return undefined;
  return value;
}

export function getSettingsLinks(config: EnvConfig = env) {
  return {
    support: infoUrl(config.settingsLinks?.support, true),
    privacy: infoUrl(config.settingsLinks?.privacy),
    terms: infoUrl(config.settingsLinks?.terms),
  };
}
