import type {ApiErrorBody, ApiErrorCode} from '@/types/api';

export class ApiError extends Error {
  readonly code: ApiErrorCode | 'NETWORK_ERROR' | 'TIMEOUT' | 'UNKNOWN_ERROR';
  readonly status?: number;
  readonly requestId?: string;
  readonly causeValue?: unknown;

  constructor(params: {
    message: string;
    code: ApiError['code'];
    status?: number;
    requestId?: string;
    causeValue?: unknown;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.requestId = params.requestId;
    this.causeValue = params.causeValue;
  }
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const maybe = value as {error?: unknown};
  if (!maybe.error || typeof maybe.error !== 'object') {
    return false;
  }
  const error = maybe.error as Record<string, unknown>;
  return (
    typeof error.code === 'string' &&
    typeof error.message === 'string' &&
    typeof error.requestId === 'string'
  );
}
