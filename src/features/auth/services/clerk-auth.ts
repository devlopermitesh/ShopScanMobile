import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { env } from '@/config/env.config';
import type { AuthService } from '../types/auth.types';

type ClerkModule = Omit<AuthService, 'restore' | 'subscribe'> & {
  restore(publishableKey: string): ReturnType<AuthService['restore']>;
  addListener: (event: string) => void;
  removeListeners: (count: number) => void;
};

function clerkModule(): ClerkModule {
  const native: ClerkModule | undefined = NativeModules.StoreScanClerk;
  if (Platform.OS !== 'android' || !native || !env.clerkPublishableKey) {
    throw new Error('Clerk authentication is unavailable in this build');
  }
  return native;
}

export const clerkAuth: AuthService = {
  restore: () => clerkModule().restore(env.clerkPublishableKey),
  refreshSession: () => clerkModule().refreshSession(),
  start: mode => clerkModule().start(mode),
  getMemberships: sessionId => clerkModule().getMemberships(sessionId),
  activateOrganization: (sessionId, organizationId) =>
    clerkModule().activateOrganization(sessionId, organizationId),
  getFreshToken: (sessionId, organizationId) =>
    clerkModule().getFreshToken(sessionId, organizationId),
  signOut: () => clerkModule().signOut(),
  subscribe: listener => {
    const native: ClerkModule | undefined = NativeModules.StoreScanClerk;
    const subscription =
      native &&
      new NativeEventEmitter(native).addListener(
        'StoreScanClerkSessionChanged',
        (identity: unknown) => {
          if (
            !identity ||
            typeof identity !== 'object' ||
            !('sessionId' in identity) ||
            !('organizationId' in identity)
          ) {
            listener(typeof identity === 'string' ? identity : null);
            return;
          }
          listener(
            typeof identity.sessionId === 'string' ? identity.sessionId : null,
            typeof identity.organizationId === 'string'
              ? identity.organizationId
              : null,
          );
        },
      );
    return () => subscription?.remove();
  },
};
