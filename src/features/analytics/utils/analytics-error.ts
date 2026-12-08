import { ZodError } from 'zod';
import { ApiError } from '@/api/client/api-error';

export function analyticsErrorMessage(error: Error | null, label: string) {
  if (
    error instanceof ZodError ||
    (error instanceof ApiError && error.code === 'INVALID_RESPONSE')
  ) {
    return `The server returned an unreadable ${label}.`;
  }
  if (error instanceof ApiError) {
    if (error.status === 429)
      return 'Too many requests. Wait a moment and try again.';
    if (error.code === 'TIMEOUT') return `The ${label} request timed out.`;
    if (error.code === 'NETWORK_ERROR')
      return `The ${label} server could not be reached.`;
    if (error.status && error.status >= 500)
      return 'Analytics is temporarily unavailable.';
  }
  return 'Try loading this selection again.';
}
