import { getAuthenticatedJson } from '@/api/client/api-client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { channelListSchema } from '../schemas/channels.schema';

export async function getChannels(
  companyId: string,
  getToken: () => Promise<string>,
  signal: AbortSignal,
) {
  const { items } = channelListSchema.parse(
    await getAuthenticatedJson(API_ENDPOINTS.channels, getToken, signal),
  );
  if (items.some(item => item.companyId !== companyId)) {
    throw new Error('Channel metadata did not match the active company');
  }
  return items.filter(item => item.archivedAt === null);
}
