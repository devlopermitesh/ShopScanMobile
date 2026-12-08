import { env } from './env.config';

export function getWorkspaceSetupUrl(config: typeof env = env): string | null {
  if (
    config.distribution !== 'internal' ||
    !config.webSetupHandoffEnabled ||
    !config.webAppUrl ||
    !config.webWorkspaceSetupPath
  ) {
    return null;
  }
  return `${config.webAppUrl}${config.webWorkspaceSetupPath}`;
}

export const webConfig = { workspaceSetupUrl: getWorkspaceSetupUrl() };
