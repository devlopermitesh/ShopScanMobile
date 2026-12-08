import { ApiError } from '@/api/client/api-error';
import { getAuthenticatedJson } from '@/api/client/api-client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { analyticsParams } from '@/features/analytics/api/analytics-params';
import {
  compareRequestSchema,
  compareResponseSchema,
  compareStoreCursorSchema,
  compareStoreSearchSchema,
  compareStoresPageSchema,
  type CompareRequest,
  type CompareStoresPage,
} from '../schemas/compare.schema';

export const compareStorePickerLimit = 20;

export function comparePath(input: CompareRequest) {
  const { left, right, filters } = compareRequestSchema.parse(input);
  const params = new URLSearchParams({ left, right });
  analyticsParams(filters).forEach((value, key) => params.set(key, value));
  return `${API_ENDPOINTS.analytics.compare}?${params.toString()}`;
}

export async function getStoreComparison(
  request: CompareRequest,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const parsed = compareRequestSchema.parse(request);
  const body = await getAuthenticatedJson(
    comparePath(parsed),
    getToken,
    signal,
  );
  const data = compareResponseSchema.parse(body);
  if (
    data.left.storeId !== parsed.left ||
    data.right.storeId !== parsed.right
  ) {
    throw new ApiError({
      message: 'Comparison unavailable',
      code: 'NOT_FOUND',
      status: 404,
    });
  }
  return data;
}

export function compareStoresPath(search: string, cursor: string | null) {
  const params = new URLSearchParams({
    sort: 'name',
    limit: String(compareStorePickerLimit),
  });
  const term = compareStoreSearchSchema.parse(search);
  if (term) {
    params.set('search', term);
  }
  if (cursor !== null) {
    params.set('cursor', compareStoreCursorSchema.parse(cursor));
  }
  return `${API_ENDPOINTS.stores}?${params.toString()}`;
}

export async function getCompareStoresPage(
  search: string,
  cursor: string | null,
  companyId: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
): Promise<CompareStoresPage> {
  const body = await getAuthenticatedJson(
    compareStoresPath(search, cursor),
    getToken,
    signal,
  );
  const page = compareStoresPageSchema.parse(body);
  if (page.items.length > compareStorePickerLimit) {
    throw new Error('The server returned more stores than requested');
  }
  if (page.items.some(store => store.companyId !== companyId)) {
    throw new Error('The server returned a store outside this workspace');
  }
  return page;
}
