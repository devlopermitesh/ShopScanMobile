import { apiConfig } from '@/config';
import { ApiError, isApiErrorBody } from './api-error';
import type { ApiRequestOptions } from './api-types';

function buildUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

function mergeSignals(
  signals: Array<AbortSignal | undefined>,
): AbortSignal | undefined {
  const active = signals.filter((s): s is AbortSignal => Boolean(s));
  if (active.length === 0) {
    return undefined;
  }
  if (active.length === 1) {
    return active[0];
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  for (const signal of active) {
    if (signal.aborted) {
      controller.abort();
      return controller.signal;
    }
    signal.addEventListener('abort', onAbort, { once: true });
  }
  return controller.signal;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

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
    const timeoutMs = options.timeoutMs ?? config.timeoutMs;
    const timeoutController = new AbortController();
    const timeout = setTimeout(() => timeoutController.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        ...config.defaultHeaders,
        ...(options.headers ?? {}),
      };

      if (!options.skipAuth && options.authTokenProvider) {
        const token = await options.authTokenProvider();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const response = await fetch(buildUrl(config.baseUrl, path), {
        method: options.method ?? 'GET',
        headers,
        body:
          options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: mergeSignals([options.signal, timeoutController.signal]),
      });

      const body = await parseResponseBody(response);

      if (!response.ok) {
        if (isApiErrorBody(body)) {
          throw new ApiError({
            message: body.error.message,
            code: body.error.code,
            status: response.status,
            requestId: body.error.requestId,
          });
        }
        throw new ApiError({
          message: `Request failed with status ${response.status}`,
          code: 'UNKNOWN_ERROR',
          status: response.status,
          causeValue: body,
        });
      }

      return body as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError({
          message: 'Request timed out or was cancelled',
          code: 'TIMEOUT',
          causeValue: error,
        });
      }
      throw new ApiError({
        message: 'Network request failed',
        code: 'NETWORK_ERROR',
        causeValue: error,
      });
    } finally {
      clearTimeout(timeout);
    }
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
  if (!apiConfig.baseUrl.endsWith('/api/v1')) {
    throw new Error('Authenticated API is not configured');
  }
  const token = await getToken();
  if (signal.aborted) {
    throw new Error('Authenticated request was cancelled');
  }
  return apiClient.get<unknown>(path, {
    authTokenProvider: async () => token,
    signal,
  });
}
