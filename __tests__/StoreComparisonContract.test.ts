import { ApiError } from '@/api/client/api-error';
import { getAuthenticatedJson } from '@/api/client/api-client';
import {
  comparePath,
  compareStoresPath,
  getCompareStoresPage,
  getStoreComparison,
} from '@/features/compare/api/compare.api';
import {
  defaultComparisonFilters,
  initialComparisonFilters,
} from '@/features/compare/hooks/useStoreComparison';
import {
  compareResponseSchema,
  compareStoreRowSchema,
  type CompareResponse,
  type CompareStoreRow,
} from '@/features/compare/schemas/compare.schema';
import {
  comparisonColors,
  comparisonInsight,
  comparisonView,
  flattenCompareStorePages,
  nextCompareStoreCursor,
} from '@/features/compare/utils/compare.mapper';
import { queryKeys } from '@/lib/query/query-keys';
import { darkTheme, lightTheme } from '@/theme';

jest.mock('lucide-react-native', () => ({}));
jest.mock('@/api/client/api-client', () => ({
  getAuthenticatedJson: jest.fn(),
}));

const json = jest.mocked(getAuthenticatedJson);

const totals = { rawHits: 15, humanScans: 12 };
const otherTotals = { rawHits: 9, humanScans: 8 };
const payload: CompareResponse = {
  period: { from: '2026-11-01', to: '2026-11-02', timezone: 'Asia/Kolkata' },
  left: { storeId: 'harbor', storeName: 'Harbor', totals },
  right: { storeId: 'dock', storeName: 'Dock', totals: otherTotals },
  breakdown: [
    { channel: 'instagram', left: totals, right: otherTotals },
    {
      channel: 'mystery',
      left: { rawHits: 0, humanScans: 0 },
      right: otherTotals,
    },
  ],
};

const storeRow = (
  id: string,
  overrides: Partial<CompareStoreRow> = {},
): CompareStoreRow => ({
  id,
  companyId: 'company',
  name: id,
  city: null,
  isActive: true,
  ...overrides,
});

describe('Store comparison contract', () => {
  beforeEach(() => json.mockReset());

  test('builds an ordered comparison path with date and channel params', () => {
    expect(
      comparePath({
        left: 'harbor',
        right: 'dock',
        filters: { range: '30d', channel: 'instagram' },
      }),
    ).toBe(
      '/analytics/compare?left=harbor&right=dock&range=30d&channel=instagram',
    );
    expect(
      comparePath({
        left: 'harbor',
        right: 'dock',
        filters: {
          range: 'custom',
          channel: 'instagram',
          from: '2026-11-01',
          to: '2026-11-03',
        },
      }),
    ).toBe(
      '/analytics/compare?left=harbor&right=dock&range=custom&channel=instagram&from=2026-11-01&to=2026-11-03',
    );
    expect(() =>
      comparePath({
        left: 'harbor',
        right: 'harbor',
        filters: { range: '30d', channel: 'all' },
      }),
    ).toThrow();
  });

  test('validates comparison responses and rejects duplicates or invalid periods', () => {
    expect(compareResponseSchema.parse(payload).left.totals.humanScans).toBe(
      12,
    );
    expect(() =>
      compareResponseSchema.parse({
        ...payload,
        breakdown: [...payload.breakdown, payload.breakdown[0]],
      }),
    ).toThrow();
    expect(() =>
      compareResponseSchema.parse({
        ...payload,
        right: { ...payload.right, storeId: payload.left.storeId },
      }),
    ).toThrow();
    expect(() =>
      compareResponseSchema.parse({
        ...payload,
        period: { ...payload.period, to: payload.period.from },
      }),
    ).toThrow();
  });

  test('rejects a response whose ordered stores do not match the request', async () => {
    json.mockResolvedValue({
      ...payload,
      left: payload.right,
      right: payload.left,
    });
    await expect(
      getStoreComparison(
        {
          left: 'harbor',
          right: 'dock',
          filters: { range: '30d', channel: 'all' },
        },
        async () => 'token',
        new AbortController().signal,
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });
  });

  test('builds paged store picker paths with search and cursor', () => {
    expect(compareStoresPath('', null)).toBe('/stores?sort=name&limit=20');
    expect(compareStoresPath('  Dock  ', null)).toBe(
      '/stores?sort=name&limit=20&search=Dock',
    );
    expect(compareStoresPath('', 'next')).toBe(
      '/stores?sort=name&limit=20&cursor=next',
    );
  });

  test('guards picker pages by company and page size', async () => {
    json.mockResolvedValue({ items: [storeRow('dock')], nextCursor: null });
    await expect(
      getCompareStoresPage(
        '',
        null,
        'company',
        async () => 'token',
        new AbortController().signal,
      ),
    ).resolves.toMatchObject({ items: [{ id: 'dock' }] });

    json.mockResolvedValue({
      items: [storeRow('dock', { companyId: 'other' })],
      nextCursor: null,
    });
    await expect(
      getCompareStoresPage(
        '',
        null,
        'company',
        async () => 'token',
        new AbortController().signal,
      ),
    ).rejects.toThrow('outside this workspace');

    json.mockResolvedValue({
      items: Array.from({ length: 21 }, (_, index) =>
        storeRow(`store-${index}`),
      ),
      nextCursor: null,
    });
    await expect(
      getCompareStoresPage(
        '',
        null,
        'company',
        async () => 'token',
        new AbortController().signal,
      ),
    ).rejects.toThrow('more stores than requested');
  });

  test('maps channels, shared bar scale and fallbacks', () => {
    const view = comparisonView(
      compareResponseSchema.parse(payload),
      [
        {
          id: 'instagram',
          label: 'Instagram',
          color: '#E1306C',
          icon: undefined,
        },
      ],
      '#64748B',
    );
    expect(view.max).toBe(12);
    expect(view.channels[0]).toMatchObject({
      id: 'instagram',
      label: 'Instagram',
      color: '#E1306C',
    });
    expect(view.channels[1]).toMatchObject({
      id: 'mystery',
      label: 'mystery',
      color: '#64748B',
    });
    const withZero = compareResponseSchema.parse({
      ...payload,
      breakdown: [
        ...payload.breakdown,
        {
          channel: 'zero',
          left: { rawHits: 0, humanScans: 0 },
          right: { rawHits: 0, humanScans: 0 },
        },
      ],
    });
    expect(
      comparisonView(withZero, [], '#64748B').channels.map(
        channel => channel.id,
      ),
    ).toEqual(['instagram', 'mystery', 'zero']);
  });

  test('derives comparison insight with a right-store baseline', () => {
    expect(comparisonInsight(payload.left, payload.right)).toContain(
      '4 scans more than Dock',
    );
    expect(comparisonInsight(payload.left, payload.right)).toContain(
      '50% more',
    );
    expect(comparisonInsight(payload.right, payload.left)).toContain(
      '4 scans fewer than Harbor',
    );
    expect(
      comparisonInsight(payload.left, {
        ...payload.right,
        totals: { rawHits: 0, humanScans: 0 },
      }),
    ).toContain('baseline is zero');
    expect(
      comparisonInsight(payload.left, {
        ...payload.right,
        totals,
      }),
    ).toContain('Both stores recorded');
  });

  test('uses distinct side colors for each theme', () => {
    expect(comparisonColors(lightTheme)).toEqual({
      left: lightTheme.colors.primary,
      right: '#64748B',
    });
    expect(comparisonColors(darkTheme)).toEqual({
      left: darkTheme.colors.primary,
      right: '#94A3B8',
    });
  });

  test('deduplicates paginated stores and stops on repeated cursors', () => {
    const pageOne = {
      items: [storeRow('a'), storeRow('b')],
      nextCursor: 'next',
    };
    const pageTwo = {
      items: [storeRow('b'), storeRow('c')],
      nextCursor: null,
    };
    expect(
      flattenCompareStorePages([pageOne, pageTwo]).map(row => row.id),
    ).toEqual(['a', 'b', 'c']);
    expect(nextCompareStoreCursor(pageOne, [null])).toBe('next');
    expect(nextCompareStoreCursor(pageOne, ['next'])).toBeUndefined();
    expect(nextCompareStoreCursor(pageTwo, ['next'])).toBeUndefined();
  });

  test('validates inherited filters and keeps query keys isolated', () => {
    expect(initialComparisonFilters()).toEqual(defaultComparisonFilters);
    expect(
      initialComparisonFilters({ range: '7d', channel: 'instagram' }),
    ).toEqual({ range: '7d', channel: 'instagram' });
    expect(
      initialComparisonFilters({
        range: 'custom',
        channel: 'instagram',
        from: '2026-11-01',
        to: '2026-11-03',
      }),
    ).toEqual({
      range: 'custom',
      channel: 'instagram',
      from: '2026-11-01',
      to: '2026-11-03',
    });
    expect(
      initialComparisonFilters({
        range: 'custom',
        channel: 'instagram',
        from: '2026-11-03',
        to: '2026-11-01',
      }),
    ).toEqual(defaultComparisonFilters);

    expect(queryKeys.storeOptions('user', 'company', 'dock')).toEqual([
      'workspace',
      'user',
      'company',
      'stores',
      'picker',
      { search: 'dock' },
    ]);
    expect(
      queryKeys.analytics.compare('user', 'company', 'harbor', 'dock', {
        range: '30d',
        channel: 'all',
      }),
    ).toEqual([
      'workspace',
      'user',
      'company',
      'analytics',
      'compare',
      'harbor',
      'dock',
      { range: '30d', channel: 'all' },
    ]);
  });

  test('exposes the picker row schema used by the virtualized list', () => {
    expect(compareStoreRowSchema.parse(storeRow('dock')).name).toBe('dock');
  });

  test('keeps the ApiError contract for unavailable comparisons', () => {
    const error = new ApiError({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Comparison unavailable',
    });
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
