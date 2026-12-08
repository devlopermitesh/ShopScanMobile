import { skipToken, useQuery } from '@tanstack/react-query';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { queryKeys } from '@/lib/query/query-keys';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { getChannels } from '../api/channels.api';

export function useChannels() {
  const access = useVerifiedWorkspace();
  const workspace = access?.workspace;
  const allowed =
    workspace?.userId &&
    workspace.companyId &&
    workspace.permissions.includes('links:read');
  return useQuery({
    queryKey: allowed
      ? queryKeys.channels(workspace.userId, workspace.companyId)
      : ['workspace', 'unverified', 'channels'],
    queryFn:
      access && allowed
        ? ({ signal }) =>
            getChannels(workspace.companyId, access.getToken, signal)
        : skipToken,
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
    retry: retryTemporaryRequest,
  });
}
