import { useEffect, useRef, useState } from 'react';
import { Share } from 'react-native';
import { ApiError } from '@/api/client/api-error';
import { showAppToast } from '@/components/feedback/AppToast';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { nativeFileRequestId, qrFiles } from '@/lib/native/qr-files';
import { getQrImage } from '../api/qr-download.api';
import type { QrFormat, QrRecord } from '../schemas/qr-codes.schema';
import { qrContentTypes, qrFilename, qrSafeWebUrl } from '../utils/qr-assets';

export type QrActions = ReturnType<typeof useQrActions>;

type Export = { id: string; controller: AbortController };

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

  const cancel = () => {
    const job = operation.current;
    if (!job) return;
    job.controller.abort();
    files?.cancelSave(job.id);
  };

  useEffect(() => {
    visible.current = allowed;
    return () => {
      visible.current = false;
      const job = operation.current;
      if (job) {
        job.controller.abort();
        files?.cancelSave(job.id);
      }
    };
  }, [allowed, files]);

  const copy = async (kind: 'short' | 'destination', url: string) => {
    if (!allowed) return;
    try {
      await copyVerifiedLink(url);
      if (visible.current)
        showAppToast({
          title:
            kind === 'short' ? 'Short link copied.' : 'Destination URL copied.',
          tone: 'success',
        });
    } catch {
      if (visible.current)
        showAppToast({ title: 'Unable to copy the link.', tone: 'error' });
    }
  };

  const share = async (url: string) => {
    if (!allowed) return;
    try {
      await shareVerifiedLink(url);
    } catch {
      if (visible.current)
        showAppToast({
          title: 'Unable to open the share sheet.',
          tone: 'error',
        });
    }
  };

  const save = async (record: QrRecord, format: QrFormat) => {
    if (
      operation.current ||
      !allowed ||
      !online ||
      !access ||
      !files?.canSaveFiles ||
      !qrSafeWebUrl(record.shortUrl)
    )
      return false;
    const job = {
      id: nativeFileRequestId(),
      controller: new AbortController(),
    };
    operation.current = job;
    setSavingQr(record.id);
    try {
      const body = await getQrImage(
        record.id,
        format,
        access.getToken,
        job.controller.signal,
      );
      if (job.controller.signal.aborted || !visible.current) return false;
      await files.saveFile(
        job.id,
        qrFilename(record.storeName, record.channelName, format),
        qrContentTypes[format],
        body,
      );
      if (job.controller.signal.aborted || !visible.current) return false;
      showAppToast({
        title: 'QR code saved.',
        message: 'Downloads · StoreScan',
        tone: 'success',
      });
      return true;
    } catch (error) {
      if (!visible.current || job.controller.signal.aborted) return false;
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 401 || status === 402 || status === 403) {
        access.reportDenial(status);
      } else {
        showAppToast({
          title:
            status === 404
              ? 'QR code unavailable.'
              : 'Unable to save the QR code.',
          tone: 'error',
        });
      }
      return false;
    } finally {
      operation.current = null;
      if (visible.current) setSavingQr(undefined);
    }
  };

  return {
    copy,
    share,
    save,
    cancel,
    savingQr,
    canCopy: !!files && allowed,
    canExport: !!files?.canSaveFiles && allowed,
    online,
  };
}
