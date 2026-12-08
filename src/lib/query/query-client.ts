import {QueryClient} from '@tanstack/react-query';
import {queryConfig} from '@/config';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: queryConfig.staleTimeMs,
        gcTime: queryConfig.gcTimeMs,
        retry: queryConfig.retry,
        refetchOnReconnect: queryConfig.refetchOnReconnect,
        refetchOnWindowFocus: queryConfig.refetchOnWindowFocus,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export const queryClient = createAppQueryClient();
