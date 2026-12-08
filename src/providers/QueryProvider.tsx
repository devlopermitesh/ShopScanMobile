import React, { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query';

type QueryProviderProps = {
  children: React.ReactNode;
};

export function QueryProvider({ children }: QueryProviderProps) {
  useEffect(
    () =>
      NetInfo.addEventListener(state => {
        onlineManager.setOnline(
          state.isConnected !== false && state.isInternetReachable !== false,
        );
      }),
    [],
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
