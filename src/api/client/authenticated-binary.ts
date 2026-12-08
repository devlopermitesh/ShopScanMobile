import { apiConfig } from '@/config';
import { nativeFileRequestId, qrFiles } from '@/lib/native/qr-files';
import { ApiError, isApiErrorBody } from './api-error';

function errorBody(raw: string | undefined): unknown {
  try {
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function cancelled() {
  return new ApiError({
    code: 'TIMEOUT',
    message: 'File request timed out or was cancelled',
  });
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
  const [pathname] = path.split('?');
  if (
    !files ||
    !apiConfig.baseUrl.endsWith('/api/v1') ||
    !/^\/(?:[A-Za-z0-9_~%-]+\/)*[A-Za-z0-9_~%-]+$/.test(pathname) ||
    /%2f|%5c|%2e/i.test(pathname) ||
    /[#\\]/.test(path) ||
    Array.from(path).some(
      char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127,
    )
  ) {
    throw new Error('Authenticated file transport is unavailable');
  }

  if (signal.aborted) throw cancelled();
  const token = await getToken();
  if (signal.aborted) throw cancelled();
  const id = nativeFileRequestId();
  const abort = () => files.cancelFetch(id);
  const timer = setTimeout(abort, apiConfig.timeoutMs);
  signal.addEventListener('abort', abort, { once: true });
  try {
    const response = await files.fetchFile(
      id,
      `${apiConfig.baseUrl}${path}`,
      token,
      contentType,
      apiConfig.timeoutMs,
      maxBytes,
    );
    if (signal.aborted) throw cancelled();
    if (response.status < 200 || response.status >= 300) {
      const body = errorBody(response.errorBody);
      if (isApiErrorBody(body)) {
        throw new ApiError({ ...body.error, status: response.status });
      }
      throw new ApiError({
        code: 'UNKNOWN_ERROR',
        message: 'Could not load the file',
        status: response.status,
      });
    }
    if (response.contentType !== contentType || !response.body) {
      throw new Error('The server returned an unreadable file');
    }
    return {
      body: response.body,
      contentDisposition: response.contentDisposition,
    };
  } catch (error) {
    if (
      signal.aborted ||
      (error instanceof Error && 'code' in error && error.code === 'CANCELLED')
    ) {
      throw cancelled();
    }
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'NETWORK_ERROR'
    ) {
      throw new ApiError({
        code: 'NETWORK_ERROR',
        message: 'The file server could not be reached',
      });
    }
    throw error;
  } finally {
    signal.removeEventListener('abort', abort);
    clearTimeout(timer);
  }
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
