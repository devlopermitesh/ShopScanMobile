import { QueryClient, QueryObserver, skipToken } from '@tanstack/react-query';
import { apiClient } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { presentGrowth } from '@/features/analytics/utils/analytics-format';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import {
  getStoreDetails,
  storeDetailsPath,
} from '@/features/stores/api/store-details.api';
import { storeDetailsOptions } from '@/features/stores/hooks/useStoreDetails';
import { storeDetailsSchema } from '@/features/stores/schemas/store-details.schema';
import {
  channelTrendGrowth,
  deviceBreakdown,
  hourlyPoints,
  storeChartData,
} from '@/features/stores/utils/store-details.mapper';

jest.mock('lucide-react-native', () => ({}));

const scope = {
  sessionId: 'session',
  userId: 'user',
  companyId: 'company',
  organizationId: 'org',
  timezone: 'Asia/Kolkata',
  permissions: ['reports:read'],
};
const token = async () => 'mock-token';
const filters: AnalyticsFilters = { range: '30d', channel: 'all' };
const custom: AnalyticsFilters = {
  range: 'custom',
  channel: 'counter',
  from: '2026-12-01',
  to: '2026-12-04',
};
const counts = { rawHits: 7, humanScans: 5 };
const zero = { rawHits: 0, humanScans: 0 };
const observations = [
  { date: '2026-12-03', ...counts },
  { date: '2026-12-01', ...zero },
];
const response = {
  store: {
    id: 'harbor',
    name: 'Harbor',
    city: null,
    isActive: true,
    deletedAt: null,
  },
  period: { from: '2026-12-01', to: '2026-12-04', timezone: 'Asia/Kolkata' },
  totals: counts,
  comparison: {
    current: counts,
    previous: zero,
    rawHitChangePct: 100,
    humanScanChangePct: 100,
  },
  rank: 2,
  dailySeries: observations,
  channels: [
    {
      channel: 'counter',
      name: 'Old counter sign',
      accent: '#123456',
      ...counts,
    },
  ],
  channelTrends: [{ channel: 'counter', scans: observations, changePct: 100 }],
  byHour: [
    { hour: 18, ...counts },
    { hour: 7, ...zero },
  ],
  deviceSplit: [
    { deviceType: 'MOBILE', rawHits: 4, humanScans: 3 },
    { deviceType: 'SMART_DISPLAY', rawHits: 3, humanScans: 2 },
  ],
};
const empty = {
  ...response,
  totals: zero,
  comparison: {
    current: zero,
    previous: zero,
    rawHitChangePct: 0,
    humanScanChangePct: 0,
  },
  rank: null,
  dailySeries: [],
  channels: [],
  channelTrends: [],
  byHour: [],
  deviceSplit: [],
};

afterEach(() => jest.restoreAllMocks());

test('validates store analytics, required nullable fields, zero totals and sparse observations', () => {
  expect(storeDetailsSchema.parse(response)).toEqual(response);
  expect(storeDetailsSchema.parse(empty)).toEqual(empty);
  expect(
    storeDetailsSchema.safeParse({ ...response, rank: undefined }).success,
  ).toBe(false);
  for (const field of ['city', 'deletedAt']) {
    expect(
      storeDetailsSchema.safeParse({
        ...response,
        store: { ...response.store, [field]: undefined },
      }).success,
    ).toBe(false);
  }
  for (const payload of [
    { ...response, totals: { ...counts, humanScans: '5' } },
    { ...response, comparison: null },
    { ...response, dailySeries: [...observations, observations[0]] },
    { ...response, dailySeries: [{ date: custom.to, ...counts }] },
    { ...response, byHour: [{ hour: 24, ...counts }] },
  ]) {
    expect(storeDetailsSchema.safeParse(payload).success).toBe(false);
  }
});

test('encodes a store path segment, serializes canonical filters and validates custom bounds', () => {
  expect(storeDetailsPath('Bay & Pier?', filters)).toBe(
    '/analytics/stores/Bay%20%26%20Pier%3F?range=30d&channel=all',
  );
  expect(storeDetailsPath('harbor', custom)).toBe(
    '/analytics/stores/harbor?range=custom&channel=counter&from=2026-12-01&to=2026-12-04',
  );
  for (const id of [
    '',
    '.',
    '..',
    'other/store',
    'other\\store',
    ' harbor',
    'harbor\n',
    '\ud800',
  ]) {
    expect(() => storeDetailsPath(id, filters)).toThrow();
  }
  expect(() =>
    storeDetailsPath('harbor', { ...custom, to: custom.from }),
  ).toThrow();
  expect(() =>
    storeDetailsPath('harbor', { ...custom, to: '2028-01-01' }),
  ).toThrow();
});

test('passes the token and a request signal and treats inaccessible, deleted or mismatched stores as unavailable', async () => {
  const notFound = new ApiError({
    code: 'NOT_FOUND',
    message: 'Store not found',
    status: 404,
  });
  const get = jest
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce(response)
    .mockRejectedValueOnce(notFound)
    .mockResolvedValueOnce({
      ...response,
      store: { ...response.store, deletedAt: '2026-11-01T10:00:00.000Z' },
    })
    .mockResolvedValueOnce({
      ...response,
      store: { ...response.store, id: 'other' },
    });
  const signal = new AbortController().signal;
  await expect(
    getStoreDetails('harbor', filters, token, signal),
  ).resolves.toEqual(response);
  expect(get.mock.calls[0][1]?.signal?.aborted).toBe(false);
  await expect(get.mock.calls[0][1]?.authTokenProvider?.()).resolves.toBe(
    'mock-token',
  );
  await expect(getStoreDetails('harbor', filters, token, signal)).rejects.toBe(
    notFound,
  );
  await expect(
    getStoreDetails('harbor', filters, token, signal),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    getStoreDetails('harbor', filters, token, signal),
  ).rejects.toMatchObject({ status: 404 });
});

test('maps dynamic channels, chronological gaps, explicit zeros, growth and device categories', () => {
  const mapped = storeChartData(
    response,
    [{ id: 'counter', label: 'Counter card', color: '#fedcba' }],
    '#555555',
  );
  expect(mapped.channels).toMatchObject([
    { id: 'counter', label: 'Counter card', color: '#fedcba', value: 5 },
  ]);
  expect(mapped.daily.map(point => point.value)).toEqual([0, null, 5]);
  expect(mapped.multiSeries[0].values).toEqual({
    '2026-12-01': 0,
    '2026-12-03': 5,
  });
  const aggregate = storeChartData(
    { ...response, channelTrends: [] },
    [],
    '#555555',
  );
  expect(aggregate.channels).toMatchObject([
    { label: 'Old counter sign', color: '#123456' },
  ]);
  expect(aggregate.multiSeries).toEqual([]);
  expect(aggregate.daily).toHaveLength(3);
  expect(storeChartData(empty, [], '#555555')).toMatchObject({
    channels: [],
    daily: [],
    multiSeries: [],
  });
  expect(presentGrowth(response.comparison).growth.label).toBe('No baseline');
  expect(presentGrowth(empty.comparison).growth.direction).toBe('neutral');
  expect(presentGrowth(undefined).growth.direction).toBe('unavailable');
  expect(channelTrendGrowth(-25)).toMatchObject({
    direction: 'negative',
    label: '-25%',
  });
  expect(channelTrendGrowth(25)).toMatchObject({
    direction: 'positive',
    label: '+25%',
  });
  expect(channelTrendGrowth(100)).toBeUndefined();
  expect(channelTrendGrowth(undefined)).toBeUndefined();
  const hours = hourlyPoints(response.byHour);
  expect(hours).toHaveLength(24);
  expect(hours[7]).toMatchObject({ label: '07:00', value: 0 });
  expect(hours[8].value).toBeNull();
  expect(hours[18]).toMatchObject({ label: '18:00', value: 5 });
  expect(hourlyPoints(empty.byHour)).toEqual([]);
  expect(deviceBreakdown(response.deviceSplit)).toEqual({
    total: 5,
    items: [
      { id: 'MOBILE', label: 'Mobile', value: 3 },
      { id: 'SMART_DISPLAY', label: 'Smart display', value: 2 },
    ],
  });
  expect(deviceBreakdown(empty.deviceSplit)).toEqual({ total: 0, items: [] });
});

test('scopes analytics cache and skips requests without verified scope, permission or valid filters', () => {
  const options = storeDetailsOptions(scope, 'harbor', filters, token);
  expect(options.queryKey).toEqual([
    'workspace',
    'user',
    'company',
    'analytics',
    'store-detail',
    'harbor',
    filters,
  ]);
  expect(options).toMatchObject({ staleTime: 60_000, gcTime: 900_000 });
  expect(
    storeDetailsOptions(scope, 'dock', filters, token).queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storeDetailsOptions(scope, 'harbor', custom, token).queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storeDetailsOptions({ ...scope, userId: 'other' }, 'harbor', filters, token)
      .queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storeDetailsOptions(
      { ...scope, companyId: 'other' },
      'harbor',
      filters,
      token,
    ).queryKey,
  ).not.toEqual(options.queryKey);
  expect(storeDetailsOptions(undefined, 'harbor', filters, token).queryFn).toBe(
    skipToken,
  );
  const unauthorized = storeDetailsOptions(
    { ...scope, permissions: [] },
    'harbor',
    filters,
    token,
  );
  expect(unauthorized.queryFn).toBe(skipToken);
  expect(unauthorized.queryKey).not.toEqual(options.queryKey);
  expect(storeDetailsOptions(scope, 'harbor', filters, undefined).queryFn).toBe(
    skipToken,
  );
  expect(storeDetailsOptions(scope, '../harbor', filters, token).queryFn).toBe(
    skipToken,
  );
  expect(
    storeDetailsOptions(scope, 'harbor', { ...custom, to: custom.from }, token)
      .queryFn,
  ).toBe(skipToken);
});

test('maps a 366-day selection onto one calendar for many company channels', () => {
  const channels = Array.from({ length: 12 }, (_, index) => ({
    channel: `counter_${index}`,
    ...counts,
  }));
  const point = { date: '2024-12-31', ...counts };
  const year = storeDetailsSchema.parse({
    ...response,
    period: { ...response.period, from: '2024-01-01', to: '2025-01-01' },
    channels,
    dailySeries: [point],
    channelTrends: channels.map(({ channel }) => ({
      channel,
      scans: [point],
      changePct: 0,
    })),
  });
  const mapped = storeChartData(year, [], '#555555');
  expect(mapped.calendar).toHaveLength(366);
  expect(mapped.calendar.at(-1)?.id).toBe('2024-12-31');
  expect(mapped.multiSeries).toHaveLength(12);
  expect(
    mapped.multiSeries.every(series => series.values['2024-12-31'] === 5),
  ).toBe(true);
});

test('cancels superseded filters and reuses the matching fresh cache on a revisit', async () => {
  const first = storeDetailsOptions(scope, 'harbor', filters, token);
  const next = storeDetailsOptions(scope, 'harbor', custom, token);
  const result = { ...response, rank: 1 };
  let start: (signal: AbortSignal | undefined) => void = () => {};
  const started = new Promise<AbortSignal | undefined>(resolve => {
    start = resolve;
  });
  let complete: (data: typeof response) => void = () => {};
  const late = new Promise<typeof response>(resolve => {
    complete = resolve;
  });
  const get = jest
    .spyOn(apiClient, 'get')
    .mockImplementationOnce((_path, options) => {
      start(options?.signal);
      return late;
    })
    .mockResolvedValueOnce(result);
  const client = new QueryClient();
  const observer = new QueryObserver(client, first);
  const unsubscribe = observer.subscribe(() => {});
  try {
    const oldSignal = await started;
    observer.setOptions(next);
    expect(oldSignal?.aborted).toBe(true);
    await expect(client.fetchQuery(next)).resolves.toEqual(result);
    complete(response);
    await late;
    expect(observer.getCurrentResult().data).toEqual(result);
    expect(client.getQueryData(first.queryKey)).toBeUndefined();
    unsubscribe();
    await expect(client.fetchQuery(next)).resolves.toEqual(result);
    expect(get).toHaveBeenCalledTimes(2);
  } finally {
    complete(response);
    unsubscribe();
    client.clear();
  }
});
