import { getAuthenticatedFile } from '@/api/client/authenticated-binary';
import { API_ENDPOINTS } from '@/api/endpoints';
import { analyticsParams } from '@/features/analytics/api/analytics-params';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import {
  reportMaxBytes,
  reportMediaType,
  validateReport,
} from '../utils/report-csv';

export function reportExportPath(filters: AnalyticsFilters) {
  return `${API_ENDPOINTS.reportsExport}?${analyticsParams(
    filters,
  ).toString()}`;
}

export async function getReport(
  filters: AnalyticsFilters,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const { body, contentDisposition } = await getAuthenticatedFile(
    reportExportPath(filters),
    getToken,
    signal,
    reportMediaType,
    reportMaxBytes,
  );
  return validateReport(body, contentDisposition, filters);
}
