import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { useAnalyticsDenial } from '@/features/analytics/hooks/useAnalyticsDenial';
import { useAnalyticsOnline } from '@/features/analytics/hooks/useAnalyticsFilters';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { qrFiles } from '@/lib/native/qr-files';
import { queryKeys } from '@/lib/query/query-keys';
import { getQrImage } from '../api/qr-download.api';
import { qrIdSchema } from '../schemas/qr-codes.schema';
import { qrSafeWebUrl } from '../utils/qr-assets';

export function qrPreviewOptions(
  workspace: VerifiedWorkspace | undefined,
  id: string,
  enabled: boolean,
  getToken: (() => Promise<string>) | undefined,
) {
  const authorized =
    enabled &&
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('links:read') &&
    getToken &&
    qrIdSchema.safeParse(id).success;
  return queryOptions({
    queryKey: authorized
      ? queryKeys.qrPreview(workspace.userId, workspace.companyId, id)
      : ['workspace', 'unverified', 'qr-preview'],
    queryFn: authorized
      ? ({ signal }) => getQrImage(id, 'png', getToken, signal, true)
      : skipToken,
    staleTime: 120_000,
    gcTime: 0,
    retry: false,
  });
}

export function useQrPreview(id: string, shortUrl: string) {
  const access = useVerifiedWorkspace();
  const online = useAnalyticsOnline();
  const enabled =
    !!access?.workspace.permissions.includes('links:read') &&
    !!qrFiles() &&
    !!qrSafeWebUrl(shortUrl);
  const query = useQuery(
    qrPreviewOptions(access?.workspace, id, enabled, access?.getToken),
  );
  const denial = useAnalyticsDenial(access, query.error, null, false);
  return { query, denial, enabled, online };
}
