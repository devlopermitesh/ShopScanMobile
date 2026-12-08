export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface ApiRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /**
   * Future auth integration point. The app layer can provide a token resolver
   * (e.g. Clerk session token) without coupling features to auth SDK details.
   */
  authTokenProvider?: () => Promise<string | null | undefined>;
  skipAuth?: boolean;
}
