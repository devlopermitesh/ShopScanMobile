import { analyticsParams } from '@/features/analytics/api/analytics-params';
import { getAuthenticatedJson } from '@/api/client/api-client';
import { API_ENDPOINTS } from '@/api/endpoints';
import {
  storeCursorSchema,
  storesPageSchema,
  storesRequestSchema,
  type StoresRequest,
} from '../schemas/stores-analytics.schema';

export function storesPath(input: StoresRequest, cursor: string | null) {
  const { filters, search, sort, limit } = storesRequestSchema.parse(input);
  const params = analyticsParams(filters);
  if (search) {
    params.set('search', search);
  }
  params.set('sort', sort);
  params.set('limit', String(limit));
  if (cursor !== null) {
    params.set('cursor', storeCursorSchema.parse(cursor));
  }
  return `${API_ENDPOINTS.analytics.stores}?${params.toString()}`;
}

export async function getStores(
  request: StoresRequest,
  cursor: string | null,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const response = await getAuthenticatedJson(
    storesPath(request, cursor),
    getToken,
    signal,
  );
  const page = storesPageSchema.parse(response);
  if (page.items.length > request.limit) {
    throw new Error('The server returned more stores than requested');
  }
  return page;
}
