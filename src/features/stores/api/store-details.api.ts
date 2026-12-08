import { getAuthenticatedJson } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { API_ENDPOINTS } from '@/api/endpoints';
import { analyticsParams } from '@/features/analytics/api/analytics-params';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import {
  storeDetailsSchema,
  storeIdSchema,
} from '../schemas/store-details.schema';

export function storeDetailsPath(storeId: string, filters: AnalyticsFilters) {
  const id = encodeURIComponent(storeIdSchema.parse(storeId));
  return `${API_ENDPOINTS.analytics.stores}/${id}?${analyticsParams(
    filters,
  ).toString()}`;
}

export async function getStoreDetails(
  storeId: string,
  filters: AnalyticsFilters,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const body = await getAuthenticatedJson(
    storeDetailsPath(storeId, filters),
    getToken,
    signal,
  );
  const data = storeDetailsSchema.parse(body);
  if (data.store.id !== storeId || data.store.deletedAt !== null) {
    throw new ApiError({
      message: 'Store unavailable',
      code: 'NOT_FOUND',
      status: 404,
    });
  }
  return data;
}
