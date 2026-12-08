import { createApiClient } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { apiConfig } from '@/config/api.config';
import { buildApiUrl, normalizeApiBaseUrl } from '@/config/api-url';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';

const baseUrl = 'https://api.storescan.test/api/v1';
const client = createApiClient({ ...apiConfig, baseUrl, timeoutMs: 1000 });

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('validates the production API root and retains intentional HTTPS development origins', () => {
  expect(normalizeApiBaseUrl('https://api.storescan.com/api/v1/', true)).toBe(
    'https://api.storescan.com/api/v1',
  );
  expect(normalizeApiBaseUrl('https://localhost:8081/api/v1')).toBe(
    'https://localhost:8081/api/v1',
  );
  for (const value of [
    'https://localhost:8081/api/v1',
    'https://127.0.0.1/api/v1',
    'https://staging.ngrok-free.app/api/v1',
    'https://test.trycloudflare.com/api/v1',
    'https://api.storescan.com/api/v1?mode=prod',
    'https://api.storescan.com/api/v1#section',
    'https://user:pass@api.storescan.com/api/v1',
    'https://api.storescan.com:99999/api/v1',
    'https://api.storescan.com/api/v1/api/v1',
    'http://api.storescan.com/api/v1',
  ])
    expect(normalizeApiBaseUrl(value, true)).toBe('');
});

test('rejects absolute URLs, redirects in paths and traversal before asking for a token', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch');
  const authTokenProvider = jest.fn();
  for (const path of [
    'https://other.test/me',
    '//other.test/me',
    '/../me',
    '/%2E%2e/me',
    '/stores/%252fme',
    '/stores/%5cme',
    '/api/v1/me',
    '/me#fragment',
  ]) {
    await expect(client.get(path, { authTokenProvider })).rejects.toMatchObject(
      {
        code: 'NOT_CONFIGURED',
      },
    );
  }
  expect(authTokenProvider).not.toHaveBeenCalled();
  expect(fetcher).not.toHaveBeenCalled();
  const path = '/analytics/stores/Bay%20%26%20Pier%3F?range=today';
  expect(buildApiUrl(baseUrl, path)).toBe(baseUrl + path);
});

test('uses only the resolver credential and fails closed on a redirect response', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(null, {
      status: 302,
      headers: { Location: 'https://other.test/me' },
    }),
  );
  await expect(
    client.get('/me', {
      authTokenProvider: async () => 'fixture.token',
      headers: {
        authorization: 'unexpected authorization',
        Cookie: 'unexpected cookie',
        'cache-control': 'max-age=100',
      },
    }),
  ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledWith(
    baseUrl + '/me',
    expect.objectContaining({
      credentials: 'omit',
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        Authorization: 'Bearer fixture.token',
      },
    }),
  );
});

test('rejects unreadable successful responses and keeps only safe HTTP error metadata', async () => {
  const fetcher = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      new Response('<html>Sign in</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    )
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Private server detail',
            requestId: 'req-1',
          },
        }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    .mockResolvedValueOnce(
      new Response('{invalid', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  await expect(client.get('/me')).rejects.toMatchObject({
    code: 'INVALID_RESPONSE',
  });
  await expect(client.get('/me')).rejects.toMatchObject({
    code: 'UNAUTHORIZED',
    status: 403,
    requestId: 'req-1',
    message: 'Request failed with status 403',
  });
  await expect(client.get('/me')).rejects.toMatchObject({
    code: 'INVALID_RESPONSE',
  });
  expect(fetcher).toHaveBeenCalledTimes(3);
});

test('bounds a pending token lookup and never sends a request with its late result', async () => {
  jest.useFakeTimers();
  const fetcher = jest.spyOn(globalThis, 'fetch');
  let supplyToken: (token: string) => void = () => {};
  const result = client.get('/me', {
    authTokenProvider: () =>
      new Promise(resolve => {
        supplyToken = resolve;
      }),
  });
  jest.advanceTimersByTime(1000);
  await expect(result).rejects.toMatchObject({ code: 'TIMEOUT' });
  supplyToken('old.token');
  await Promise.resolve();
  expect(fetcher).not.toHaveBeenCalled();
});

test('cancels a pending JSON request without treating it as a network failure', async () => {
  const fetcher = jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => new Promise(() => {}));
  const controller = new AbortController();
  const result = client.get('/me', { signal: controller.signal });
  controller.abort();
  await expect(result).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
});

test('only retries temporary failures twice and skips authorization, cancellation and rate limits', () => {
  const temporary = new ApiError({
    code: 'INTERNAL',
    status: 503,
    message: '',
  });
  expect(
    [0, 1, 2].map(count => retryTemporaryRequest(count, temporary)),
  ).toEqual([true, true, false]);
  for (const [status, code] of [
    [401, 'UNAUTHENTICATED'],
    [402, 'SUBSCRIPTION_REQUIRED'],
    [403, 'UNAUTHORIZED'],
    [404, 'NOT_FOUND'],
    [429, 'RATE_LIMITED'],
    [undefined, 'CANCELLED'],
    [undefined, 'INVALID_RESPONSE'],
  ] as const) {
    const error = new ApiError({ status, code, message: '' });
    expect(retryTemporaryRequest(0, error)).toBe(false);
  }
});
