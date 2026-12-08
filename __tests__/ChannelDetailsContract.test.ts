import { channelAnalyticsPath } from '@/features/channels/api/channel-analytics.api';
import {
  defaultChannelRange,
  initialChannelRange,
} from '@/features/channels/hooks/useChannelDetails';
import { channelAnalyticsSchema } from '@/features/channels/schemas/channel-analytics.schema';
import { channelAnalyticsView } from '@/features/channels/utils/channel-analytics.mapper';
import { queryKeys } from '@/lib/query/query-keys';

jest.mock('lucide-react-native', () => ({}));

const totals = { rawHits: 10, humanScans: 8 };
const previous = { rawHits: 5, humanScans: 4 };
const payload = {
  channel: 'instagram',
  channelName: 'Instagram',
  channelAccent: '#E1306C',
  period: { from: '2026-11-01', to: '2026-11-04', timezone: 'Asia/Kolkata' },
  totals,
  comparison: {
    current: totals,
    previous,
    rawHitChangePct: 100,
    humanScanChangePct: 100,
  },
  bestStore: { storeId: 'a', storeName: 'Alpha', humanScans: 8 },
  lowestStore: { storeId: 'b', storeName: 'Beta', humanScans: 1 },
  dailySeries: [
    { date: '2026-11-01', ...totals },
    { date: '2026-11-03', rawHits: 0, humanScans: 0 },
  ],
  stores: [
    {
      storeId: 'a',
      storeName: 'Alpha',
      city: 'Mumbai',
      isActive: true,
      ...totals,
      previous,
      changePct: 100,
      channelMix: [
        {
          channel: 'instagram',
          name: 'Instagram',
          accent: '#E1306C',
          ...totals,
        },
      ],
    },
    {
      storeId: 'b',
      storeName: 'Beta',
      city: null,
      isActive: false,
      rawHits: 2,
      humanScans: 1,
      previous: { rawHits: 0, humanScans: 0 },
      changePct: 100,
      channelMix: [],
    },
  ],
};

describe('Channel analytics contract', () => {
  test('builds a path-based channel request without a channel query param', () => {
    expect(channelAnalyticsPath('instagram', { range: '30d' })).toBe(
      '/analytics/channels/instagram?range=30d',
    );
    const custom = channelAnalyticsPath('instagram', {
      range: 'custom',
      from: '2026-11-01',
      to: '2026-11-04',
    });
    expect(custom).toContain('range=custom');
    expect(custom).toContain('from=2026-11-01');
    expect(custom).toContain('to=2026-11-04');
    expect(custom).not.toContain('channel=');
    expect(() => channelAnalyticsPath('all', { range: '30d' })).toThrow();
  });

  test('validates the channel result and rejects duplicate or out-of-period rows', () => {
    const parsed = channelAnalyticsSchema.parse(payload);
    expect(parsed.channel).toBe('instagram');
    expect(parsed.stores).toHaveLength(2);

    expect(() =>
      channelAnalyticsSchema.parse({
        ...payload,
        stores: [...payload.stores, payload.stores[0]],
      }),
    ).toThrow();
    expect(() =>
      channelAnalyticsSchema.parse({
        ...payload,
        dailySeries: [{ date: '2026-10-31', ...totals }],
      }),
    ).toThrow();
  });

  test('maps the response using the shared channel presentation and a shared bar scale', () => {
    const view = channelAnalyticsView(
      channelAnalyticsSchema.parse(payload),
      [],
      '#64748B',
    );
    expect(view.max).toBe(8);
    expect(view.stores.map(store => store.rank)).toEqual([1, 2]);
    expect(view.descriptor).toMatchObject({
      id: 'instagram',
      label: 'Instagram',
      color: '#E1306C',
    });
    expect(view.daily).toHaveLength(3);
    expect(view.daily[0]).toMatchObject({ id: '2026-11-01', value: 8 });
    expect(view.daily[1]).toMatchObject({ id: '2026-11-02', value: null });
    expect(view.daily[2]).toMatchObject({ id: '2026-11-03', value: 0 });
    expect(view.stores[0].growth.direction).toBe('positive');
    expect(view.stores[1].growth).toMatchObject({
      direction: 'unavailable',
      label: 'No baseline',
    });
  });

  test('derives a valid local range from inherited filters', () => {
    expect(initialChannelRange()).toEqual(defaultChannelRange);
    expect(initialChannelRange({ range: '7d', channel: 'instagram' })).toEqual({
      range: '7d',
    });
    expect(
      initialChannelRange({
        range: 'custom',
        from: '2026-11-01',
        to: '2026-11-04',
        channel: 'instagram',
      }),
    ).toEqual({ range: 'custom', from: '2026-11-01', to: '2026-11-04' });
    expect(
      initialChannelRange({
        range: 'custom',
        from: '2026-11-04',
        to: '2026-11-01',
        channel: 'instagram',
      }),
    ).toEqual(defaultChannelRange);
  });

  test('scopes channel detail query keys by workspace, channel and filters', () => {
    expect(
      queryKeys.analytics.channelDetail('user', 'company', 'instagram', {
        range: '30d',
      }),
    ).toEqual([
      'workspace',
      'user',
      'company',
      'analytics',
      'channel-detail',
      'instagram',
      { range: '30d' },
    ]);
  });
});
