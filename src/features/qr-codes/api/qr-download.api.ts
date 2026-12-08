import { API_ENDPOINTS } from '@/api/endpoints';
import { getAuthenticatedBinary } from '@/api/client/authenticated-binary';
import {
  qrFormatSchema,
  qrIdSchema,
  type QrFormat,
} from '../schemas/qr-codes.schema';
import {
  qrAssetLimit,
  qrContentTypes,
  validateQrAsset,
} from '../utils/qr-assets';

export function qrDownloadPath(id: string, format: QrFormat, preview = false) {
  const params = new URLSearchParams({ format: qrFormatSchema.parse(format) });
  if (preview) params.set('preview', '1');
  return `${API_ENDPOINTS.qrCodes}/${encodeURIComponent(
    qrIdSchema.parse(id),
  )}/download?${params.toString()}`;
}

export async function getQrImage(
  id: string,
  format: QrFormat,
  getToken: () => Promise<string>,
  signal: AbortSignal,
  preview = false,
) {
  const body = await getAuthenticatedBinary(
    qrDownloadPath(id, format, preview),
    getToken,
    signal,
    qrContentTypes[format],
    qrAssetLimit,
  );
  return validateQrAsset(body, format);
}
