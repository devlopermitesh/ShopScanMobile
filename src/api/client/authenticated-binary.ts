import { apiConfig } from '@/config';
import { buildApiUrl } from '@/config/api-url';
import { nativeFileRequestId, qrFiles } from '@/lib/native/qr-files';
import { ApiError, httpError } from './api-error';
import { requestCancelled, withRequestDeadline } from './request-lifetime';

function errorBody(raw: string | undefined): unknown {
  try {
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

type ImageMediaType = 'image/png' | 'image/svg+xml';

export async function getAuthenticatedFile(
  path: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
  contentType: ImageMediaType | 'text/csv',
  maxBytes: number,
) {
  const files = qrFiles();
  const url = buildApiUrl(apiConfig.baseUrl, path);
  if (!files || !url) {
    throw new ApiError({
      code: 'NOT_CONFIGURED',
      message: 'Authenticated file transport is unavailable',
    });
  }

  return withRequestDeadline(
    signal,
    apiConfig.timeoutMs,
    async requestSignal => {
      const token = await getToken();
      if (requestSignal.aborted) throw requestCancelled();
      const id = nativeFileRequestId();
      const abort = () => files.cancelFetch(id);
      requestSignal.addEventListener('abort', abort, { once: true });
      try {
        const response = await files.fetchFile(
          id,
          url,
          token,
          contentType,
          apiConfig.timeoutMs,
          maxBytes,
        );
        if (requestSignal.aborted) throw requestCancelled();
        if (response.status < 200 || response.status >= 300) {
          throw httpError(response.status, errorBody(response.errorBody));
        }
        if (response.contentType !== contentType || !response.body) {
          throw new ApiError({
            code: 'INVALID_RESPONSE',
            message: 'The server returned an unreadable file',
          });
        }
        return {
          body: response.body,
          contentDisposition: response.contentDisposition,
        };
      } catch (error) {
        if (requestSignal.aborted) throw requestCancelled();
        const code =
          error instanceof Error && 'code' in error ? error.code : undefined;
        if (code === 'CANCELLED') throw requestCancelled();
        if (code === 'TIMEOUT' || code === 'NETWORK_ERROR') {
          throw new ApiError({
            code,
            message: 'The file server could not be reached',
          });
        }
        throw error;
      } finally {
        requestSignal.removeEventListener('abort', abort);
      }
    },
  );
}

export async function getAuthenticatedBinary(
  path: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
  contentType: ImageMediaType,
  maxBytes: number,
) {
  const { body } = await getAuthenticatedFile(
    path,
    getToken,
    signal,
    contentType,
    maxBytes,
  );
  return body;
}
