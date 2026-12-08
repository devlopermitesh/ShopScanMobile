import { createContext, useContext } from 'react';
import type { ProtectedDenial, VerifiedWorkspace } from '../types/access.types';

type WorkspaceContextValue = {
  workspace: VerifiedWorkspace;
  getToken: () => Promise<string>;
  reportDenial: (status: ProtectedDenial) => void;
};

export const VerifiedWorkspaceContext =
  createContext<WorkspaceContextValue | null>(null);

export function useVerifiedWorkspace() {
  return useContext(VerifiedWorkspaceContext);
}
