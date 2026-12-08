/**
 * Query key convention:
 * workspace -> user scope -> company scope -> feature -> params
 *
 * Even though the product is one-user/one-company, scoping keys by user/company
 * prevents stale cross-session data after account/session transitions.
 */
export const queryKeys = {
  workspace: (userId: string, companyId: string) =>
    ['workspace', userId, companyId] as const,
  me: (userId: string) => ['workspace', userId, 'me'] as const,
  stores: (userId: string, companyId: string) =>
    [...queryKeys.workspace(userId, companyId), 'stores'] as const,
  storeOptions: (userId: string, companyId: string, search: string) =>
    [...queryKeys.stores(userId, companyId), 'picker', { search }] as const,
  channels: (userId: string, companyId: string) =>
    [...queryKeys.workspace(userId, companyId), 'channels', 'active'] as const,
  qrCodes: (
    userId: string,
    companyId: string,
    filters: Record<string, unknown>,
  ) =>
    [
      ...queryKeys.workspace(userId, companyId),
      'qr-codes',
      'list',
      filters,
    ] as const,
  qrPreview: (userId: string, companyId: string, id: string) =>
    [
      ...queryKeys.workspace(userId, companyId),
      'qr-codes',
      'preview',
      id,
    ] as const,
  analytics: {
    root: (userId: string, companyId: string) =>
      [...queryKeys.workspace(userId, companyId), 'analytics'] as const,
    stores: (
      userId: string,
      companyId: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.analytics.root(userId, companyId),
        'stores',
        filters,
      ] as const,
    storeDetail: (
      userId: string,
      companyId: string,
      storeId: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.analytics.root(userId, companyId),
        'store-detail',
        storeId,
        filters,
      ] as const,
    overview: (
      userId: string,
      companyId: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.analytics.root(userId, companyId),
        'overview',
        filters,
      ] as const,
    channelDetail: (
      userId: string,
      companyId: string,
      channel: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.analytics.root(userId, companyId),
        'channel-detail',
        channel,
        filters,
      ] as const,
    compare: (
      userId: string,
      companyId: string,
      leftStoreId: string,
      rightStoreId: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.analytics.root(userId, companyId),
        'compare',
        leftStoreId,
        rightStoreId,
        filters,
      ] as const,
  },
};
