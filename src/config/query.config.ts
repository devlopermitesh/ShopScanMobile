export const queryConfig = {
  staleTimeMs: 60_000,
  gcTimeMs: 15 * 60_000,
  retry: 1,
  refetchOnReconnect: true,
  refetchOnWindowFocus: false,
} as const;
