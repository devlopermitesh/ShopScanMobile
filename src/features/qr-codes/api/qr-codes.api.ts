import { API_ENDPOINTS } from '@/api/endpoints';
import { getAuthenticatedJson } from '@/api/client/api-client';
import {
  qrFiltersSchema,
  qrListSchema,
  type QrFilters,
} from '../schemas/qr-codes.schema';

export function qrListPath(input: Partial<QrFilters>) {
  const { search, channelId, storeId, limit } = qrFiltersSchema.parse(input);
  const params = new URLSearchParams({ limit: String(limit) });
  if (search) params.set('search', search);
  if (channelId) params.set('channelId', channelId);
  if (storeId) params.set('storeId', storeId);
  return `${API_ENDPOINTS.qrCodes}?${params.toString()}`;
}

export async function getQrCodes(
  filters: QrFilters,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const { items } = qrListSchema.parse(
    await getAuthenticatedJson(qrListPath(filters), getToken, signal),
  );
  if (
    items.length > filters.limit ||
    items.some(
      item =>
        (filters.channelId && item.channelId !== filters.channelId) ||
        (filters.storeId && item.storeId !== filters.storeId),
    )
  ) {
    throw new Error('The returned QR list did not match its selection');
  }
  return items;
}
