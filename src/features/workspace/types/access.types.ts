import type { AccountProfile } from '@/features/auth/types/auth.types';
import type { Workspace } from '../schemas/workspace.schema';

export type AccessState =
  | 'initializing'
  | 'unauthenticated'
  | 'authenticating'
  | 'verifying_email'
  | 'checking_workspace'
  | 'company_required'
  | 'subscription_required'
  | 'payment_pending'
  | 'permission_denied'
  | 'authenticated'
  | 'recoverable_error';

export type VerifiedWorkspace = {
  sessionId: string;
  userId: string;
  companyId: string;
  organizationId: string;
  timezone: string;
  permissions: readonly string[];
  details?: {
    companyName: string;
    entitlements: Workspace['entitlements'];
    profile?: AccountProfile;
    role?: string | null;
  };
};

export type ProtectedDenial = 401 | 402 | 403;

export type WorkspaceAccess =
  | { state: 'authenticated'; sessionId: string; workspace: VerifiedWorkspace }
  | {
      state: Exclude<AccessState, 'authenticated'>;
      sessionId?: string;
      canManageBilling?: boolean;
    };
