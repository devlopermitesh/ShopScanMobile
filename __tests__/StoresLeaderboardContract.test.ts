import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';
import { apiClient } from '@/api/client/api-client';
import { ApiError } from '@/api/client/api-error';
import { distributionData } from '@/components/charts/chart-data';
import {
  getStores,
  storesPath,
} from '@/features/stores/api/stores-analytics.api';
import { storesLeaderboardOptions } from '@/features/stores/hooks/useStoresLeaderboard';
import {
  storesPageSchema,
  type StoresRequest,
} from '@/features/stores/schemas/stores-analytics.schema';
import {
  flattenStorePages,
  getNextStoreCursor,
  leaderboardChannels,
  storeChannelMix,
  storeGrowth,
} from '@/features/stores/utils/stores-presentation';

jest.mock('lucide-react-native', () => ({}));

const row = {
  storeId: 'harbor',
  storeName: 'Harbor',
  city: null,
  isActive: true,
  humanScans: 5,
  rawHits: 7,
  changePct: 25,
  previous: { humanScans: 4, rawHits: 6 },
  channelMix: [
    {
      channel: 'counter',
      name: 'Counter',
      accent: '#aa3366',
      humanScans: 3,
      rawHits: 4,
    },
    {
      channel: 'archive',
      name: 'Archived poster',
      accent: '#445566',
      humanScans: 2,
      rawHits: 3,
    },
  ],
};
const page = { items: [row], nextCursor: 'next +?&' };
const request: StoresRequest = {
  filters: { range: '30d', channel: 'all' },
  sort: 'most',
  limit: 20,
};
const scope = {
  sessionId: 'session',
  userId: 'user',
  companyId: 'company',
  organizationId: 'org',
  timezone: 'Asia/Kolkata',
  permissions: ['reports:read'],
};
const token = async () => 'mock-token';

afterEach(() => jest.restoreAllMocks());

test('validates the leaderboard response without inventing nullable fields, trends or rank', () => {
  expect(storesPageSchema.parse(page)).toEqual(page);
  expect(storesPageSchema.parse({ items: [], nextCursor: null })).toEqual({
    items: [],
    nextCursor: null,
  });
  expect(storesPageSchema.safeParse({ ...page, nextCursor: '' }).success).toBe(
    false,
  );
  expect(
    storesPageSchema.safeParse({ ...page, items: [{ ...row, previous: null }] })
      .success,
  ).toBe(false);
  expect(
    storesPageSchema.safeParse({
      ...page,
      items: [{ ...row, channelMix: [...row.channelMix, row.channelMix[0]] }],
    }).success,
  ).toBe(false);
  expect(storesPageSchema.parse(page).items[0]).not.toHaveProperty(
    'dailySeries',
  );
});

test('serializes trimmed search, presets, custom ranges, sort and opaque cursor', () => {
  expect(storesPath(request, null)).toBe(
    '/analytics/stores?range=30d&channel=all&sort=most&limit=20',
  );
  expect(
    storesPath(
      { ...request, search: '  Harbor & Bay  ', sort: 'fastest' },
      page.nextCursor,
    ),
  ).toBe(
    '/analytics/stores?range=30d&channel=all&search=Harbor+%26+Bay&sort=fastest&limit=20&cursor=next+%2B%3F%26',
  );
  expect(
    storesPath(
      {
        ...request,
        filters: {
          range: 'custom',
          from: '2026-12-01',
          to: '2026-12-03',
          channel: 'counter',
        },
        sort: 'least',
      },
      null,
    ),
  ).toBe(
    '/analytics/stores?range=custom&channel=counter&from=2026-12-01&to=2026-12-03&sort=least&limit=20',
  );
  expect(() =>
    storesPath(
      {
        ...request,
        filters: {
          range: 'custom',
          from: '2026-12-01',
          to: '2026-12-01',
          channel: 'all',
        },
      },
      null,
    ),
  ).toThrow();
  expect(() =>
    storesPath({ ...request, search: 'a'.repeat(81) }, null),
  ).toThrow();
});

test('passes the bearer token and propagates cancellation to the shared client', async () => {
  const get = jest.spyOn(apiClient, 'get').mockResolvedValue(page);
  const controller = new AbortController();
  const { signal } = controller;
  await expect(getStores(request, null, token, signal)).resolves.toEqual(page);
  expect(get.mock.calls[0][1]?.signal?.aborted).toBe(false);
  await expect(get.mock.calls[0][1]?.authTokenProvider?.()).resolves.toBe(
    'mock-token',
  );

  get.mockImplementationOnce(async () => {
    controller.abort();
    return page;
  });
  await expect(getStores(request, null, token, signal)).rejects.toMatchObject({
    code: 'CANCELLED',
  });
  expect(get.mock.calls[1][1]?.signal?.aborted).toBe(true);
});

test('keeps backend order, stops repeated cursors, and deduplicates store IDs', () => {
  expect(getNextStoreCursor(page, [null])).toBe(page.nextCursor);
  expect(getNextStoreCursor(page, [null, page.nextCursor])).toBeUndefined();
  expect(
    getNextStoreCursor({ ...page, nextCursor: null }, [null]),
  ).toBeUndefined();
  const second = { ...row, storeId: 'other' };
  expect(
    flattenStorePages([page, { items: [row, second], nextCursor: null }]),
  ).toEqual([row, second]);
});

test('maps historical and dynamic channel colors, zeros and growth without fake trends', () => {
  const metadata = [{ id: 'counter', label: 'Counter card', color: '#778899' }];
  const channels = leaderboardChannels([row], metadata, 'all', '#666666');
  expect(channels.map(item => [item.label, item.color])).toEqual([
    ['Counter card', '#778899'],
    ['Archived poster', '#445566'],
  ]);
  const [counter, archived] = distributionData(
    storeChannelMix(row, channels),
  ).parts;
  expect(counter.fraction).toBeCloseTo(0.6);
  expect(archived.fraction).toBeCloseTo(0.4);
  expect(
    storeChannelMix(
      row,
      leaderboardChannels([row], metadata, 'counter', '#666666'),
    ).map(item => item.value),
  ).toEqual([3]);
  expect(storeChannelMix({ ...row, channelMix: [] }, channels)).toEqual([]);
  expect(storeGrowth(row).direction).toBe('positive');
  expect(
    storeGrowth({ ...row, humanScans: 0, changePct: -100 }).direction,
  ).toBe('negative');
  expect(
    storeGrowth({
      ...row,
      previous: { ...row.previous, humanScans: 0 },
      changePct: 100,
    }).label,
  ).toBe('No baseline');
  expect(storeGrowth({ humanScans: 0 }).direction).toBe('unavailable');
});

test('segments cache by verified user, company and server filters but excludes cursor', () => {
  const options = storesLeaderboardOptions(scope, request, token);
  expect(options.queryKey).toEqual([
    'workspace',
    'user',
    'company',
    'analytics',
    'stores',
    {
      range: '30d',
      channel: 'all',
      sort: 'most',
      limit: 20,
    },
  ]);
  expect(
    storesLeaderboardOptions(
      { ...scope, companyId: 'different' },
      request,
      token,
    ).queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storesLeaderboardOptions({ ...scope, userId: 'different' }, request, token)
      .queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storesLeaderboardOptions(scope, { ...request, sort: 'least' }, token)
      .queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    storesLeaderboardOptions(scope, { ...request, search: 'Bay' }, token)
      .queryKey,
  ).not.toEqual(options.queryKey);
  expect(
    typeof storesLeaderboardOptions(undefined, request, token).queryFn,
  ).toBe('symbol');
  expect(
    typeof storesLeaderboardOptions(
      { ...scope, permissions: [] },
      request,
      token,
    ).queryFn,
  ).toBe('symbol');
});

test('fetches cursor pages, preserves data after an error, and stops at null', async () => {
  const client = new QueryClient();
  const get = jest
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce(page)
    .mockRejectedValueOnce(
      new ApiError({
        code: 'BAD_REQUEST',
        status: 400,
        message: 'Invalid cursor',
      }),
    )
    .mockResolvedValueOnce({
      items: [{ ...row, storeId: 'second' }],
      nextCursor: null,
    });
  const observer = new InfiniteQueryObserver(
    client,
    storesLeaderboardOptions(scope, request, token),
  );
  try {
    const first = await observer.refetch();
    expect(first.data?.pageParams).toEqual([null]);
    expect(observer.getCurrentResult().hasNextPage).toBe(true);
    const failure = await observer.fetchNextPage();
    expect(failure.isFetchNextPageError).toBe(true);
    expect(failure.data?.pages).toEqual([page]);
    const complete = await observer.fetchNextPage();
    expect(complete.data?.pageParams).toEqual([null, page.nextCursor]);
    expect(complete.hasNextPage).toBe(false);
    expect(get).toHaveBeenCalledTimes(3);
  } finally {
    observer.destroy();
    client.clear();
  }
});
