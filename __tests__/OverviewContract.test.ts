import { onlineManager, QueryClient } from '@tanstack/react-query';
import { apiClient } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { getChannels } from '@/features/channels/api/channels.api';
import { channelListSchema } from '@/features/channels/schemas/channels.schema';
import { overviewPath } from '@/features/dashboard/api/overview.api';
import { overviewQueryOptions } from '@/features/dashboard/hooks/useOverview';
import {
  customRangeSchema,
  overviewSchema,
} from '@/features/dashboard/schemas/overview.schema';
import {
  calendarKey,
  calendarDate,
  todayInTimezone,
} from '@/features/analytics/utils/calendar';
import {
  channelSlices,
  dailyPoints,
  presentGrowth,
} from '@/features/dashboard/utils/overview-presentation';
import { useFiltersStore } from '@/store/filters.store';

jest.mock('lucide-react-native', () => ({}));

const totals = { rawHits: 7, humanScans: 4 };
const zero = { rawHits: 0, humanScans: 0 };
const payload = {
  period: { from: '2026-11-01', to: '2026-11-04', timezone: 'Asia/Kolkata' },
  totals,
  topStore: null,
  topChannel: { channel: 'custom_source', humanScans: 4 },
  topChannelLabel: 'Custom source',
  comparison: {
    current: totals,
    previous: zero,
    rawHitChangePct: 100,
    humanScanChangePct: 100,
  },
  dailySeries: [
    { date: '2026-11-03', ...totals },
    { date: '2026-11-01', ...zero },
  ],
  channelSplit: [
    {
      channel: 'custom_source',
      name: 'Custom source',
      accent: '#123456',
      ...totals,
    },
  ],
  deviceSplit: [],
  topStores: [],
};
const workspace = {
  userId: 'user',
  companyId: 'company',
  organizationId: 'org',
  sessionId: 'session',
  timezone: 'Asia/Kolkata',
  permissions: ['reports:read'],
};
const channel = {
  id: 'id',
  companyId: 'company',
  key: 'custom_source',
  name: 'Custom source',
  icon: 'generic',
  accent: '#123456',
  defaultDestinationUrl: null,
  archivedAt: null,
};
const token = async () => 'mock-token';

afterEach(() => {
  useFiltersStore.getState().resetFilters();
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

test('validates actual response fields, nullable leaders, zero totals, and malformed data', () => {
  expect(overviewSchema.parse(payload).topStore).toBeNull();
  expect(
    overviewSchema.safeParse({
      ...payload,
      topChannel: null,
      totals: zero,
      dailySeries: [],
    }).success,
  ).toBe(true);
  expect(
    overviewSchema.safeParse({ ...payload, topStore: undefined }).success,
  ).toBe(false);
  expect(
    overviewSchema.safeParse({ ...payload, totals: { humanScans: -1 } })
      .success,
  ).toBe(false);
  expect(
    overviewSchema.safeParse({
      ...payload,
      dailySeries: [...payload.dailySeries, payload.dailySeries[0]],
    }).success,
  ).toBe(false);
});

test('validates dynamic channel metadata and checks its company', async () => {
  const archived = {
    ...channel,
    id: 'older',
    key: 'older',
    archivedAt: '2026-01-01T00:00:00.000Z',
  };
  expect(
    channelListSchema.safeParse({ items: [channel, archived] }).success,
  ).toBe(true);
  const get = jest
    .spyOn(apiClient, 'get')
    .mockResolvedValue({ items: [channel, archived] });
  await expect(
    getChannels('company', token, new AbortController().signal),
  ).resolves.toEqual([channel]);
  expect(get.mock.calls[0][0]).toBe('/channels');
  await expect(
    getChannels('wrong-company', token, new AbortController().signal),
  ).rejects.toThrow('active company');
});

test('serializes all presets and sends only canonical custom dates and channel keys', () => {
  for (const range of ['today', '7d', '30d'] as const) {
    expect(overviewPath({ range, channel: 'all' })).toBe(
      `/analytics/overview?range=${range}&channel=all`,
    );
  }
  expect(
    overviewPath({
      range: 'custom',
      channel: 'custom_source',
      from: '2026-11-01',
      to: '2026-11-03',
    }),
  ).toBe(
    '/analytics/overview?range=custom&channel=custom_source&from=2026-11-01&to=2026-11-03',
  );
  expect(() =>
    overviewPath({ range: 'today', channel: 'all&range=30d' }),
  ).toThrow();
});

test('preserves picker calendar dates at timezone boundaries and validates inclusive custom dates', () => {
  const instant = new Date('2026-11-01T00:30:00.000Z');
  expect(todayInTimezone('America/Los_Angeles', instant)).toBe('2026-10-31');
  expect(todayInTimezone('Asia/Kolkata', instant)).toBe('2026-11-01');
  expect(calendarKey(calendarDate('2026-02-28'))).toBe('2026-02-28');
  expect(
    customRangeSchema.parse({ start: '2028-02-29', end: '2028-02-29' }),
  ).toEqual({ from: '2028-02-29', to: '2028-03-01' });
  for (const input of [
    { start: '2026-02-30', end: '2026-03-01' },
    { start: '2026-03-02', end: '2026-03-01' },
    { start: '2026-01-01', end: '2027-01-02' },
  ]) {
    expect(customRangeSchema.safeParse(input).success).toBe(false);
  }
});

test('commits filter changes atomically and restores account defaults', () => {
  const store = useFiltersStore.getState();
  expect(store).toMatchObject({
    analyticsRange: '30d',
    selectedChannel: 'all',
    customRange: null,
  });
  store.setSelectedChannel('custom_source');
  store.setAnalyticsRange('today');
  store.applyCustomRange({ from: '2026-10-01', to: '2026-10-02' });
  expect(useFiltersStore.getState()).toMatchObject({
    analyticsRange: 'custom',
    selectedChannel: 'custom_source',
    customRange: { from: '2026-10-01', to: '2026-10-02' },
  });
  store.resetFilters();
  expect(useFiltersStore.getState()).toMatchObject({
    analyticsRange: '30d',
    selectedChannel: 'all',
    customRange: null,
  });
});

test('maps dates in order with zero and missing values and preserves historical channel colors', () => {
  const data = overviewSchema.parse(payload);
  expect(dailyPoints(data).map(point => [point.id, point.value])).toEqual([
    ['2026-11-01', 0],
    ['2026-11-02', null],
    ['2026-11-03', 4],
  ]);
  expect(dailyPoints({ ...data, dailySeries: [] })).toEqual([]);
  expect(channelSlices(data.channelSplit, [], '#999999')[0]).toMatchObject({
    id: 'custom_source',
    label: 'Custom source',
    color: '#123456',
    value: 4,
  });
  expect(
    channelSlices(
      [{ channel: 'other', accent: 'invalid', ...zero }],
      [],
      '#999999',
    )[0],
  ).toMatchObject({ color: '#999999', value: 0 });
});

test('shows growth direction and omits a percentage when the baseline is missing', () => {
  const comparison = payload.comparison;
  expect(presentGrowth(undefined).growth.direction).toBe('unavailable');
  expect(presentGrowth(comparison).growth).toEqual({
    direction: 'unavailable',
    label: 'No baseline',
  });
  expect(
    presentGrowth({
      ...comparison,
      previous: totals,
      current: zero,
      humanScanChangePct: -100,
    }).growth.direction,
  ).toBe('negative');
  expect(
    presentGrowth({ ...comparison, previous: { ...totals, humanScans: 2 } })
      .growth.direction,
  ).toBe('positive');
  expect(
    presentGrowth({ ...comparison, current: zero, humanScanChangePct: 0 })
      .growth.direction,
  ).toBe('neutral');
});

test('gates the query, isolates user and company, and reuses exact filter cache entries', async () => {
  const client = new QueryClient();
  const get = jest.spyOn(apiClient, 'get').mockResolvedValue(payload);
  const today = overviewQueryOptions(
    workspace,
    { range: 'today', channel: 'all' },
    token,
  );
  const recent = overviewQueryOptions(
    workspace,
    { range: '7d', channel: 'all' },
    token,
  );
  const unverified = overviewQueryOptions(
    undefined,
    { range: 'today', channel: 'all' },
    token,
  );
  const forbidden = overviewQueryOptions(
    { ...workspace, permissions: [] },
    { range: 'today', channel: 'all' },
    token,
  );
  expect(typeof unverified.queryFn).toBe('symbol');
  expect(typeof forbidden.queryFn).toBe('symbol');
  try {
    await client.fetchQuery(today);
    await client.fetchQuery(recent);
    await client.fetchQuery(today);
    await client.fetchQuery(
      overviewQueryOptions(
        { ...workspace, companyId: 'another-company' },
        { range: 'today', channel: 'all' },
        token,
      ),
    );
    await client.fetchQuery(
      overviewQueryOptions(
        { ...workspace, userId: 'another-user' },
        { range: 'today', channel: 'all' },
        token,
      ),
    );
    expect(get).toHaveBeenCalledTimes(4);
  } finally {
    client.clear();
  }
});

test.each([401, 402, 403])(
  'never retries HTTP %s as a temporary analytics error',
  async status => {
    const client = new QueryClient();
    const get = jest
      .spyOn(apiClient, 'get')
      .mockRejectedValue(
        new ApiError({ code: 'UNAUTHORIZED', status, message: 'Denied' }),
      );
    try {
      await expect(
        client.fetchQuery(
          overviewQueryOptions(
            workspace,
            { range: 'today', channel: 'all' },
            token,
          ),
        ),
      ).rejects.toMatchObject({ status });
      expect(get).toHaveBeenCalledTimes(1);
    } finally {
      client.clear();
    }
  },
);

test('bounds retries for a network failure and recovers when the server responds', async () => {
  const store = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  const request = overviewQueryOptions(
    workspace,
    { range: 'today', channel: 'all' },
    token,
  );
  const get = jest.spyOn(apiClient, 'get').mockRejectedValue(
    new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Network request failed',
    }),
  );
  try {
    await expect(store.fetchQuery(request)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
    expect(get).toHaveBeenCalledTimes(3);
    get.mockResolvedValue(payload);
    await expect(store.fetchQuery(request)).resolves.toMatchObject({ totals });
  } finally {
    store.clear();
  }
});
