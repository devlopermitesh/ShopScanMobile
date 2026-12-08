export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHENTICATED'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SUBSCRIPTION_REQUIRED'
  | 'STORE_LIMIT_REACHED'
  | 'INVALID_DESTINATION'
  | 'RATE_LIMITED'
  | 'NOT_CONFIGURED'
  | 'INTERNAL';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
  };
}
