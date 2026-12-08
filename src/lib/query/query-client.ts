import {QueryClient} from '@tanstack/react-query';
import {queryConfig} from '@/config';
import {retryTemporaryRequest} from './retry-temporary-request';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: queryConfig.staleTimeMs,
        gcTime: queryConfig.gcTimeMs,
        retry: retryTemporaryRequest,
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
