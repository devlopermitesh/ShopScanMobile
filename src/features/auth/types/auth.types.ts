export type AuthMode = 'sign-in' | 'sign-up';

export type AccountProfile = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  imageUrl?: string | null;
};

export type AuthSession = {
  id: string;
  userId: string;
  organizationId: string | null;
  profile?: AccountProfile;
};

export interface AuthService {
  restore(): Promise<AuthSession | null>;
  refreshSession(): Promise<AuthSession | null>;
  start(mode: AuthMode): Promise<boolean>;
  getMemberships(
    sessionId: string,
  ): Promise<{
    count: number;
    organizationId: string | null;
    role?: string | null;
  }>;
  activateOrganization(
    sessionId: string,
    organizationId: string,
  ): Promise<void>;
  getFreshToken(sessionId: string, organizationId: string): Promise<string>;
  signOut(): Promise<void>;
  subscribe(
    onChange: (sessionId: string | null, organizationId?: string | null) => void,
  ): () => void;
}
