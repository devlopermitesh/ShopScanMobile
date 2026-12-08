import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share } from 'react-native';
import { ApiError } from '@/api/client/api-error';
import { showAppToast } from '@/components/feedback/AppToast';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { nativeFileRequestId, qrFiles } from '@/lib/native/qr-files';
import { getQrImage } from '../api/qr-download.api';
import type { QrFormat, QrRecord } from '../schemas/qr-codes.schema';
import { qrContentTypes, qrFilename, qrSafeWebUrl } from '../utils/qr-assets';

export type QrActions = ReturnType<typeof useQrActions>;

type Export = { cancel: () => void };

export async function copyVerifiedLink(url: string) {
  const safe = qrSafeWebUrl(url);
  const files = qrFiles();
  if (!safe || !files) throw new Error('Clipboard unavailable');
  await files.copyText(safe);
}

export function shareVerifiedLink(url: string) {
  const safe = qrSafeWebUrl(url);
  if (!safe) throw new Error('Short link unavailable');
  return Share.share({ message: safe });
}

export function useQrActions(allowed: boolean, online: boolean) {
  const access = useVerifiedWorkspace();
  const files = qrFiles();
  const visible = useRef(false);
  const operation = useRef<Export | null>(null);
  const [savingQr, setSavingQr] = useState<string>();

  const cancel = useCallback(() => operation.current?.cancel(), []);
  const scope = access?.signal;

  useEffect(() => {
    visible.current = allowed;
    return () => {
      visible.current = false;
      cancel();
    };
  }, [allowed, cancel, scope]);

  const copy = useCallback(
    async (kind: 'short' | 'destination', url: string) => {
      if (!allowed || !scope || scope.aborted) return;
      try {
        await copyVerifiedLink(url);
        if (visible.current && !scope.aborted)
          showAppToast({
            title:
              kind === 'short'
                ? 'Short link copied.'
                : 'Destination URL copied.',
            tone: 'success',
          });
      } catch {
        if (visible.current && !scope.aborted)
          showAppToast({ title: 'Unable to copy the link.', tone: 'error' });
      }
    },
    [allowed, scope],
  );

  const share = useCallback(
    async (url: string) => {
      if (!allowed || !scope || scope.aborted) return;
      try {
        await shareVerifiedLink(url);
      } catch {
        if (visible.current && !scope.aborted)
          showAppToast({
            title: 'Unable to open the share sheet.',
            tone: 'error',
          });
      }
    },
    [allowed, scope],
  );

  const save = useCallback(
    async (record: QrRecord, format: QrFormat) => {
      if (
        operation.current ||
        !allowed ||
        !online ||
        !access ||
        access.signal.aborted ||
        !files?.canSaveFiles ||
        !qrSafeWebUrl(record.shortUrl)
      )
        return false;
      const id = nativeFileRequestId();
      const controller = new AbortController();
      const abort = () => {
        if (controller.signal.aborted) return;
        controller.abort();
        files.cancelSave(id);
      };
      access.signal.addEventListener('abort', abort, { once: true });
      operation.current = { cancel: abort };
      setSavingQr(record.id);
      try {
        const body = await getQrImage(
          record.id,
          format,
          access.getToken,
          controller.signal,
        );
        if (controller.signal.aborted || !visible.current) return false;
        await files.saveFile(
          id,
          qrFilename(record.storeName, record.channelName, format),
          qrContentTypes[format],
          body,
        );
        if (controller.signal.aborted || !visible.current) return false;
        showAppToast({
          title: 'QR code saved.',
          message: 'Downloads · StoreScan',
          tone: 'success',
        });
        return true;
      } catch (error) {
        if (!visible.current || controller.signal.aborted) return false;
        const status = error instanceof ApiError ? error.status : undefined;
        if (status === 401 || status === 402) {
          access.reportDenial(status);
        } else {
          showAppToast({
            title:
              status === 403 || status === 404
                ? 'QR code unavailable.'
                : 'Unable to save the QR code.',
            tone: 'error',
          });
        }
        return false;
      } finally {
        access.signal.removeEventListener('abort', abort);
        operation.current = null;
        if (visible.current) setSavingQr(undefined);
      }
    },
    [access, allowed, files, online],
  );

  return useMemo(
    () => ({
      copy,
      share,
      save,
      cancel,
      savingQr,
      canCopy: !!files && allowed,
      canExport: !!files?.canSaveFiles && allowed,
      online,
    }),
    [copy, share, save, cancel, savingQr, files, allowed, online],
  );
}
