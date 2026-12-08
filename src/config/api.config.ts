import {env} from './env.config';

/**
 * API base URL convention:
 * - API_BASE_URL includes the versioned API root, e.g. https://host/api/v1
 * - Feature endpoint paths are relative, e.g. /me, /stores
 * This avoids duplicate /api/v1 segments.
 */
export const apiConfig = {
  baseUrl: env.apiBaseUrl,
  timeoutMs: env.apiTimeoutMs,
  defaultHeaders: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
} as const;

export type ApiConfig = typeof apiConfig;
