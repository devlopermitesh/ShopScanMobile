import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { resolveWorkspace } from '@/features/workspace/hooks/resolve-workspace';
import type {
  ProtectedDenial,
  VerifiedWorkspace,
  WorkspaceAccess,
} from '@/features/workspace/types/access.types';
import { useFiltersStore } from '@/store/filters.store';
import { clerkAuth } from '../services/clerk-auth';
import type { AuthMode, AuthService } from '../types/auth.types';

export function useAppAccess(auth: AuthService = clerkAuth) {
  const client = useQueryClient();
  const [access, setAccess] = useState<WorkspaceAccess>({
    state: 'initializing',
  });
  const [authError, setAuthError] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const verified = useRef<VerifiedWorkspace | null>(null);
  const lastWorkspace = useRef<VerifiedWorkspace | null>(null);
  const currentSession = useRef<string | null>(null);
  const operation = useRef<
    'checking' | 'authenticating' | 'signing_out' | null
  >(null);
  const epoch = useRef(0);
  const accessCheck = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const signedOutLocally = useRef(false);

  const clearProtectedData = useCallback(async () => {
    verified.current = null;
    lastWorkspace.current = null;
    useFiltersStore.getState().resetFilters();
    const filters = { queryKey: ['workspace'] };
    await client.cancelQueries(filters);
    client.removeQueries(filters);
  }, [client]);

  const checkAccess = useCallback(
    async (denial?: ProtectedDenial) => {
      if (operation.current || signedOutLocally.current) {
        return;
      }
      operation.current = 'checking';
      const started = ++epoch.current;
      const check = new AbortController();
      accessCheck.current = check;
      const isCurrent = () => mounted.current && started === epoch.current;
      verified.current = null;
      try {
        setAccess({ state: 'checking_workspace' });
        const previousSession = currentSession.current;
        if (denial) {
          await clearProtectedData();
        }
        const restored = await auth.restore();
        if (!isCurrent()) {
          return;
        }
        if (restored && !previousSession) {
          currentSession.current = restored.id;
        }
        const session = restored && (await auth.refreshSession());
        if (!isCurrent()) {
          return;
        }
        if (session?.id !== previousSession || !session) {
          await clearProtectedData();
        }
        if (!isCurrent()) {
          return;
        }
        currentSession.current = session?.id ?? null;
        if (!session) {
          setAccess({ state: 'unauthenticated' });
          return;
        }
        const next = await resolveWorkspace(
          auth,
          session,
          client,
          check.signal,
        );
        if (!isCurrent()) {
          return;
        }
        const prior = lastWorkspace.current;
        if (
          prior &&
          (next.state !== 'authenticated' ||
            prior.companyId !== next.workspace.companyId ||
            prior.organizationId !== next.workspace.organizationId)
        ) {
          await clearProtectedData();
        }
        if (!isCurrent()) {
          return;
        }
        if (next.state === 'authenticated') {
          if (denial) {
            setAccess({
              sessionId: session.id,
              state:
                denial === 403
                  ? 'permission_denied'
                  : denial === 402
                  ? 'subscription_required'
                  : 'recoverable_error',
              canManageBilling:
                next.workspace.permissions.includes('billing:manage'),
            });
            return;
          }
          verified.current = next.workspace;
          lastWorkspace.current = next.workspace;
        }
        setAccess(next);
      } catch {
        if (isCurrent()) {
          setAccess({
            state: 'recoverable_error',
            sessionId: currentSession.current ?? undefined,
          });
        }
      } finally {
        if (isCurrent()) {
          operation.current = null;
          accessCheck.current = null;
        }
      }
    },
    [auth, clearProtectedData, client],
  );

  useEffect(() => {
    mounted.current = true;
    checkAccess();

    let previous = AppState.currentState;
    const appStateSubscription = AppState.addEventListener('change', next => {
      if (
        next === 'active' &&
        previous !== 'active' &&
        currentSession.current
      ) {
        checkAccess();
      }
      previous = next;
    });
    const unsubscribe = auth.subscribe(sessionId => {
      if (operation.current === 'authenticating' || signedOutLocally.current) {
        return;
      }
      if (currentSession.current && sessionId !== currentSession.current) {
        const changed = ++epoch.current;
        accessCheck.current?.abort();
        currentSession.current = null;
        setAccess({ state: 'checking_workspace' });
        const pending = clearProtectedData();
        pending.then(() => {
          if (mounted.current && changed === epoch.current) {
            operation.current = null;
            checkAccess();
          }
        });
      }
    });
    return () => {
      mounted.current = false;
      epoch.current += 1;
      accessCheck.current?.abort();
      operation.current = null;
      appStateSubscription.remove();
      unsubscribe();
      clearProtectedData();
    };
  }, [auth, checkAccess, clearProtectedData]);

  const startAuth = async (mode: AuthMode) => {
    if (operation.current) {
      return;
    }
    operation.current = 'authenticating';
    const started = epoch.current;
    setAuthError(false);
    setAccess({ state: 'authenticating' });
    let signedIn = false;
    try {
      signedIn = await auth.start(mode);
    } catch {
      if (mounted.current && started === epoch.current) {
        setAuthError(true);
      }
    } finally {
      if (mounted.current && started === epoch.current) {
        operation.current = null;
        if (signedIn) {
          signedOutLocally.current = false;
          await checkAccess();
        } else {
          setAccess({ state: 'unauthenticated' });
        }
      }
    }
  };

  const signOut = async () => {
    if (operation.current === 'signing_out') {
      return;
    }
    signedOutLocally.current = true;
    const started = ++epoch.current;
    accessCheck.current?.abort();
    operation.current = 'signing_out';
    setLogoutFailed(false);
    setAccess({ state: 'initializing' });
    try {
      await clearProtectedData();
      await auth.signOut();
      if (mounted.current && started === epoch.current) {
        currentSession.current = null;
        setAuthError(false);
        signedOutLocally.current = false;
        setAccess({ state: 'unauthenticated' });
      }
    } catch {
      if (mounted.current && started === epoch.current) {
        setLogoutFailed(true);
        setAccess({ state: 'recoverable_error' });
      }
    } finally {
      if (mounted.current && started === epoch.current) {
        operation.current = null;
      }
    }
  };

  const getToken = async (workspace: VerifiedWorkspace) => {
    if (verified.current !== workspace) {
      throw new Error('Workspace session changed');
    }
    const token = await auth.getFreshToken(
      workspace.sessionId,
      workspace.organizationId,
    );
    if (verified.current !== workspace) {
      throw new Error('Workspace session changed');
    }
    return token;
  };

  const reportDenial = (
    workspace: VerifiedWorkspace,
    status: ProtectedDenial,
  ) => {
    if (verified.current === workspace) {
      checkAccess(status);
    }
  };

  return {
    access,
    authError,
    logoutFailed,
    checkAccess: () => checkAccess(),
    startAuth,
    signOut,
    getToken,
    reportDenial,
  };
}
