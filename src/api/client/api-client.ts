import { apiConfig } from '@/config';
import { buildApiUrl } from '@/config/api-url';
import { ApiError, httpError } from './api-error';
import type { ApiRequestOptions } from './api-types';
import { requestCancelled, withRequestDeadline } from './request-lifetime';

export interface ApiClient {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T>;
  get<T>(
    path: string,
    options?: Omit<ApiRequestOptions, 'method' | 'body'>,
  ): Promise<T>;
}

export function createApiClient(config = apiConfig): ApiClient {
  async function request<T>(
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    const url = buildApiUrl(config.baseUrl, path);
    if (!url) {
      throw new ApiError({
        code: 'NOT_CONFIGURED',
        message: 'API destination is unavailable',
      });
    }

    return withRequestDeadline(
      options.signal,
      options.timeoutMs ?? config.timeoutMs,
      async signal => {
        const headers: Record<string, string> = {
          ...config.defaultHeaders,
          ...(options.headers ?? {}),
        };
        for (const name of Object.keys(headers)) {
          if (/^(authorization|cookie|cache-control)$/i.test(name))
            delete headers[name];
        }
        headers['Cache-Control'] = 'no-store';

        if (!options.skipAuth && options.authTokenProvider) {
          const token = await options.authTokenProvider();
          if (signal.aborted) throw requestCancelled();
          if (!token || /[^A-Za-z0-9_.-]/.test(token)) {
            throw new ApiError({
              code: 'UNAUTHENTICATED',
              message: 'Session credential is unavailable',
            });
          }
          headers.Authorization = `Bearer ${token}`;
        }

        let response: Response;
        try {
          const requestOptions: RequestInit & { redirect: 'error' } = {
            method: options.method ?? 'GET',
            headers,
            body:
              options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
            credentials: 'omit',
            redirect: 'error',
            signal,
          };
          response = await fetch(url, requestOptions);
        } catch {
          if (signal.aborted) throw requestCancelled();
          throw new ApiError({
            message: 'Network request failed',
            code: 'NETWORK_ERROR',
          });
        }
        if (signal.aborted) throw requestCancelled();
        if (
          response.redirected ||
          (response.status >= 300 && response.status < 400)
        ) {
          throw new ApiError({
            code: 'INVALID_RESPONSE',
            message: 'API redirects are disabled',
          });
        }
        if (response.status === 204) return undefined as T;
        const contentType = response.headers
          .get('content-type')
          ?.split(';')[0]
          .trim()
          .toLowerCase();
        const body: unknown =
          contentType === 'application/json'
            ? await response.json().catch(() => undefined)
            : undefined;
        if (signal.aborted) throw requestCancelled();
        if (!response.ok) throw httpError(response.status, body);
        if (body === undefined) {
          throw new ApiError({
            code: 'INVALID_RESPONSE',
            message: 'The server returned unreadable JSON',
          });
        }
        return body as T;
      },
    );
  }

  return {
    request,
    get<T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>) {
      return request<T>(path, { ...options, method: 'GET' });
    },
  };
}

export const apiClient = createApiClient();

export async function getAuthenticatedJson(
  path: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  if (!buildApiUrl(apiConfig.baseUrl, path)) {
    throw new ApiError({
      code: 'NOT_CONFIGURED',
      message: 'Authenticated API is unavailable',
    });
  }
  return withRequestDeadline(
    signal,
    apiConfig.timeoutMs,
    async requestSignal => {
      const token = await getToken();
      if (requestSignal.aborted) throw requestCancelled();
      return apiClient.get<unknown>(path, {
        authTokenProvider: async () => token,
        signal: requestSignal,
      });
    },
  );
}
