import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import {
  requestCancelled,
  withRequestDeadline,
} from '@/api/client/request-lifetime';
import { apiConfig } from '@/config/api.config';
import { resolveWorkspace } from '@/features/workspace/hooks/resolve-workspace';
import type {
  ProtectedDenial,
  VerifiedWorkspace,
  WorkspaceAccess,
} from '@/features/workspace/types/access.types';
import { useFiltersStore } from '@/store/filters.store';
import { clerkAuth } from '../services/clerk-auth';
import type { AuthMode, AuthService } from '../types/auth.types';

type OpenAccess = Extract<WorkspaceAccess, { state: 'authenticated' }>;
type AppAccess =
  | Exclude<WorkspaceAccess, OpenAccess>
  | (OpenAccess & { signal: AbortSignal });

type WorkspaceScope = {
  workspace: VerifiedWorkspace;
  controller: AbortController;
  tokenFlight?: Promise<string>;
};

const protectedQueries = { queryKey: ['workspace'] };
const pendingSignOut = new WeakSet<AuthService>();

function workspaceChanged(
  previous: VerifiedWorkspace,
  next: VerifiedWorkspace,
) {
  return (
    previous.userId !== next.userId ||
    previous.companyId !== next.companyId ||
    previous.organizationId !== next.organizationId ||
    previous.timezone !== next.timezone ||
    previous.permissions.length !== next.permissions.length ||
    previous.permissions.some(
      permission => !next.permissions.includes(permission),
    )
  );
}

export function useAppAccess(auth: AuthService = clerkAuth) {
  const client = useQueryClient();
  const [access, setAccess] = useState<AppAccess>(() => ({
    state: pendingSignOut.has(auth) ? 'recoverable_error' : 'initializing',
  }));
  const [authError, setAuthError] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(() => pendingSignOut.has(auth));
  const verified = useRef<WorkspaceScope | null>(null);
  const lastWorkspace = useRef<VerifiedWorkspace | null>(null);
  const currentSession = useRef<string | null>(null);
  const operation = useRef<
    'checking' | 'authenticating' | 'signing_out' | null
  >(null);
  const epoch = useRef(0);
  const accessCheck = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  const closeScope = useCallback(() => {
    const scope = verified.current;
    verified.current = null;
    scope?.controller.abort();
  }, []);

  const clearProtectedData = useCallback(() => {
    closeScope();
    lastWorkspace.current = null;
    useFiltersStore.getState().resetFilters();
    const cancellation = client.cancelQueries(protectedQueries);
    client.removeQueries(protectedQueries);
    return cancellation;
  }, [client, closeScope]);

  const checkAccess = useCallback(
    async (denial?: ProtectedDenial) => {
      if (operation.current || pendingSignOut.has(auth)) {
        return;
      }
      operation.current = 'checking';
      const started = ++epoch.current;
      const check = new AbortController();
      accessCheck.current = check;
      const isCurrent = () => mounted.current && started === epoch.current;
      closeScope();
      try {
        setAccess({ state: 'checking_workspace' });
        const previousSession = currentSession.current;
        if (denial) await clearProtectedData();
        else await client.cancelQueries(protectedQueries);
        if (!isCurrent()) return;
        const restored = await auth.restore();
        if (!isCurrent()) {
          return;
        }
        if (restored && !previousSession) {
          currentSession.current = restored.id;
        }
        if (restored && !onlineManager.isOnline()) {
          setAccess({ state: 'recoverable_error', sessionId: restored.id });
          return;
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
            workspaceChanged(prior, next.workspace))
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
          const controller = new AbortController();
          verified.current = { workspace: next.workspace, controller };
          lastWorkspace.current = next.workspace;
          setAccess({ ...next, signal: controller.signal });
          return;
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
    [auth, clearProtectedData, client, closeScope],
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
    const unsubscribeNetwork = NetInfo.addEventListener(state => {
      const online =
        state.isConnected !== false && state.isInternetReachable !== false;
      if (online && !onlineManager.isOnline() && currentSession.current) {
        checkAccess();
      }
      onlineManager.setOnline(online);
    });
    const unsubscribe = auth.subscribe((sessionId, organizationId) => {
      if (operation.current === 'authenticating' || pendingSignOut.has(auth)) {
        return;
      }
      if (currentSession.current && sessionId !== currentSession.current) {
        const changed = ++epoch.current;
        accessCheck.current?.abort();
        operation.current = 'checking';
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
      if (sessionId && !currentSession.current && !operation.current) {
        checkAccess();
      }
      const currentWorkspace = verified.current?.workspace;
      if (
        currentWorkspace &&
        organizationId !== undefined &&
        organizationId !== currentWorkspace.organizationId
      ) {
        checkAccess();
      }
    });
    return () => {
      mounted.current = false;
      epoch.current += 1;
      accessCheck.current?.abort();
      operation.current = null;
      appStateSubscription.remove();
      unsubscribeNetwork();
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
    pendingSignOut.add(auth);
    const started = ++epoch.current;
    accessCheck.current?.abort();
    operation.current = 'signing_out';
    setLogoutFailed(false);
    setAccess({ state: 'initializing' });
    try {
      await clearProtectedData();
      await auth.signOut();
      pendingSignOut.delete(auth);
      if (mounted.current && started === epoch.current) {
        currentSession.current = null;
        setAuthError(false);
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

  const getToken = useCallback(
    async (workspace: VerifiedWorkspace) => {
      const scope = verified.current;
      if (scope?.workspace !== workspace) throw requestCancelled();
      const pending =
        scope.tokenFlight ??
        withRequestDeadline(scope.controller.signal, apiConfig.timeoutMs, () =>
          auth.getFreshToken(workspace.sessionId, workspace.organizationId),
        );
      scope.tokenFlight = pending;
      try {
        const token = await pending;
        if (verified.current !== scope) throw requestCancelled();
        return token;
      } finally {
        if (scope.tokenFlight === pending) scope.tokenFlight = undefined;
      }
    },
    [auth],
  );

  const reportDenial = useCallback(
    (workspace: VerifiedWorkspace, status: ProtectedDenial) => {
      if (verified.current?.workspace === workspace) {
        checkAccess(status);
      }
    },
    [checkAccess],
  );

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
