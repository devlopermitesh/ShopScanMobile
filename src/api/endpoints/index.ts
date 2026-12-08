/**
 * Endpoint path constants live close to features when implemented.
 * This shared index exists only as the stable import surface for transport-layer code.
 *
 * Convention: API_BASE_URL already includes /api/v1, so endpoint paths are relative
 * (e.g. "/me", "/stores/:id").
 */
export const API_ENDPOINTS = {
  me: '/me',
  channels: '/channels',
  stores: '/stores',
  qrCodes: '/qr-codes',
  analytics: {
    overview: '/analytics/overview',
    stores: '/analytics/stores',
    channels: '/analytics/channels',
    compare: '/analytics/compare',
  },
  reportsExport: '/reports/export',
  billing: {
    subscribe: '/billing/subscribe',
    cancel: '/billing/cancel',
  },
} as const;
