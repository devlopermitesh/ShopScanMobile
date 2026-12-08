import { useEffect } from 'react';
import { ApiError } from '@/api/client/api-error';
import type { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';

export function useAnalyticsDenial(
  access: ReturnType<typeof useVerifiedWorkspace>,
  analyticsError: Error | null,
  channelsError: Error | null,
  channelPermissionRequired = false,
) {
  const status =
    analyticsError instanceof ApiError ? analyticsError.status : undefined;
  const channelStatus =
    channelsError instanceof ApiError ? channelsError.status : undefined;
  const denial =
    status === 401 || status === 402 || status === 403
      ? status
      : channelStatus === 401 ||
        channelStatus === 402 ||
        (channelStatus === 403 && channelPermissionRequired)
      ? channelStatus
      : undefined;

  useEffect(() => {
    if (denial) {
      access?.reportDenial(denial);
    }
  }, [access, denial]);

  return denial;
}
