import type { ApiErrorBody, ApiErrorCode } from '@/types/api';

export class ApiError extends Error {
  readonly code:
    | ApiErrorCode
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'CANCELLED'
    | 'INVALID_RESPONSE'
    | 'UNKNOWN_ERROR';
  readonly status?: number;
  readonly requestId?: string;

  constructor(params: {
    message: string;
    code: ApiError['code'];
    status?: number;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.requestId = params.requestId;
  }
}

const codes: ReadonlySet<string> = new Set<ApiErrorCode>([
  'BAD_REQUEST',
  'UNAUTHENTICATED',
  'UNAUTHORIZED',
  'NOT_FOUND',
  'CONFLICT',
  'SUBSCRIPTION_REQUIRED',
  'STORE_LIMIT_REACHED',
  'INVALID_DESTINATION',
  'RATE_LIMITED',
  'NOT_CONFIGURED',
  'INTERNAL',
]);

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const maybe = value as { error?: unknown };
  if (!maybe.error || typeof maybe.error !== 'object') {
    return false;
  }
  const error = maybe.error as Record<string, unknown>;
  return (
    typeof error.code === 'string' &&
    codes.has(error.code) &&
    typeof error.message === 'string' &&
    typeof error.requestId === 'string'
  );
}

export function httpError(status: number, body: unknown) {
  const error = isApiErrorBody(body) ? body.error : undefined;
  return new ApiError({
    code: error?.code ?? 'UNKNOWN_ERROR',
    message: `Request failed with status ${status}`,
    status,
    requestId:
      error &&
      error.requestId.length > 0 &&
      error.requestId.length <= 80 &&
      !/[^\w-]/.test(error.requestId)
        ? error.requestId
        : undefined,
  });
}
