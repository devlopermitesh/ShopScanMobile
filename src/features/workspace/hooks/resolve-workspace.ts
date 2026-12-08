import type { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/client/api-error';
import { requestCancelled } from '@/api/client/request-lifetime';
import type {
  AuthService,
  AuthSession,
} from '@/features/auth/types/auth.types';
import { retryTemporaryRequest } from '@/lib/query/retry-temporary-request';
import { queryKeys } from '@/lib/query/query-keys';
import { getWorkspace } from '../api/get-workspace';
import type { WorkspaceAccess } from '../types/access.types';

export async function resolveWorkspace(
  auth: AuthService,
  session: AuthSession,
  client: QueryClient,
  accessSignal: AbortSignal,
): Promise<WorkspaceAccess> {
  const ensureChecking = () => {
    if (accessSignal.aborted) {
      throw requestCancelled();
    }
  };
  ensureChecking();
  const { id: sessionId, userId } = session;
  const membership = await auth.getMemberships(sessionId);
  ensureChecking();
  if (membership.count === 0) {
    return { state: 'company_required', sessionId };
  }
  if (membership.count > 1) {
    return { state: 'permission_denied', sessionId };
  }
  const { organizationId } = membership;
  if (!organizationId) {
    throw new Error('Clerk returned an incomplete membership list');
  }
  if (session.organizationId !== organizationId) {
    await auth.activateOrganization(sessionId, organizationId);
  }

  ensureChecking();
  const queryKey = queryKeys.me(userId);
  await client.invalidateQueries({
    queryKey,
    exact: true,
    refetchType: 'none',
  });
  ensureChecking();
  const cancelQuery = () => {
    client.cancelQueries({ queryKey, exact: true });
  };
  accessSignal.addEventListener('abort', cancelQuery, { once: true });
  try {
    const workspace = await client.fetchQuery({
      queryKey,
      queryFn: ({ signal }) =>
        getWorkspace(
          userId,
          () => auth.getFreshToken(sessionId, organizationId),
          signal,
        ),
      staleTime: 0,
      networkMode: 'always',
      retry: retryTemporaryRequest,
    });
    ensureChecking();
    if (!workspace.permissions.includes('reports:read')) {
      return { state: 'permission_denied', sessionId };
    }
    if (workspace.entitlements.hasAccess) {
      return {
        state: 'authenticated',
        sessionId,
        workspace: {
          sessionId,
          userId,
          organizationId,
          companyId: workspace.company.id,
          timezone: workspace.company.timezone,
          permissions: workspace.permissions,
          details: {
            companyName: workspace.company.name,
            entitlements: workspace.entitlements,
            profile: session.profile,
            role: membership.role,
          },
        },
      };
    }
    return {
      state:
        workspace.entitlements.status === 'PENDING'
          ? 'payment_pending'
          : 'subscription_required',
      sessionId,
      canManageBilling: workspace.permissions.includes('billing:manage'),
    };
  } catch (error) {
    ensureChecking();
    if (error instanceof ApiError) {
      if (error.status === 403) {
        return { state: 'permission_denied', sessionId };
      }
      if (error.status === 402 && error.code === 'SUBSCRIPTION_REQUIRED') {
        return { state: 'subscription_required', sessionId };
      }
    }
    throw error;
  } finally {
    accessSignal.removeEventListener('abort', cancelQuery);
  }
}
