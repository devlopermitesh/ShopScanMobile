import { getAuthenticatedJson } from '@/api/client/api-client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { workspaceSchema } from '../schemas/workspace.schema';

export async function getWorkspace(
  userId: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const response = await getAuthenticatedJson(
    API_ENDPOINTS.me,
    getToken,
    signal,
  );
  const workspace = workspaceSchema.parse(response);
  if (workspace.user.id !== userId) {
    throw new Error('Workspace identity did not match the active account');
  }
  return workspace;
}
