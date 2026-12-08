import { ApiError } from '@/api/client/api-error';

export function retryTemporaryRequest(failureCount: number, error: Error) {
  return (
    failureCount < 2 &&
    error instanceof ApiError &&
    (error.code === 'NETWORK_ERROR' ||
      error.code === 'TIMEOUT' ||
      (error.status !== undefined && error.status >= 500))
  );
}
