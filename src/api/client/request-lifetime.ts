import { ApiError } from './api-error';

export function requestCancelled() {
  return new ApiError({
    code: 'CANCELLED',
    message: 'Request was cancelled',
  });
}

export async function withRequestDeadline<T>(
  parent: AbortSignal | undefined,
  timeoutMs: number,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  if (parent?.aborted) throw requestCancelled();
  const controller = new AbortController();
  let rejectDeadline: (error: ApiError) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    rejectDeadline = reject;
  });
  const interrupt = (error: ApiError) => {
    rejectDeadline(error);
    controller.abort();
  };
  const cancel = () => interrupt(requestCancelled());
  const timer = setTimeout(
    () =>
      interrupt(
        new ApiError({ code: 'TIMEOUT', message: 'Request timed out' }),
      ),
    timeoutMs,
  );
  parent?.addEventListener('abort', cancel, { once: true });
  try {
    return await Promise.race([interrupted, run(controller.signal)]);
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener('abort', cancel);
  }
}
