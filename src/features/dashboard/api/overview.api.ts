import { analyticsParams } from '@/features/analytics/api/analytics-params';
import { getAuthenticatedJson } from '@/api/client/api-client';
import { API_ENDPOINTS } from '@/api/endpoints';
import {
  overviewSchema,
  type OverviewRequest,
} from '../schemas/overview.schema';

export function overviewPath(input: OverviewRequest) {
  return `${API_ENDPOINTS.analytics.overview}?${analyticsParams(
    input,
  ).toString()}`;
}

export async function getOverview(
  input: OverviewRequest,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  return overviewSchema.parse(
    await getAuthenticatedJson(overviewPath(input), getToken, signal),
  );
}
