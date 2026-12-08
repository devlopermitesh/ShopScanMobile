import {
  chartDomain,
  chartValueLabel,
  distributionData,
  finiteValue,
} from '@/components/charts/chart-data';
import type { ChartSlice } from '@/components/charts/chart.types';

function slice(id: string, value: number | null): ChartSlice {
  return { id, label: id, color: 'red', value };
}

describe('chart data', () => {
  test('distinguishes missing data from zero in domains and labels', () => {
    expect(chartDomain([])).toBeNull();
    expect(
      chartDomain([null, finiteValue(Number.NaN), finiteValue(undefined)]),
    ).toBeNull();
    expect(chartDomain([null, 0, 0])).toEqual([0, 1]);
    expect(chartDomain([-5, null, 12])).toEqual([-5, 12]);
    expect(chartValueLabel(null)).toBe('Unavailable');
    expect(chartValueLabel(0)).toBe('0');
  });

  test('preserves zeros and missing entries without dividing a zero total', () => {
    const result = distributionData([
      slice('zero', 0),
      slice('missing', null),
      slice('invalid', -1),
    ]);
    expect(result.hasValues).toBe(true);
    expect(result.entries.map(item => item.value)).toEqual([0, null, null]);
    expect(result.parts).toEqual([]);
    expect(distributionData([]).hasValues).toBe(false);
  });

  test('normalizes positive entries even when the unscaled sum overflows', () => {
    const { parts } = distributionData([
      slice('a', Number.MAX_VALUE),
      slice('b', Number.MAX_VALUE),
      slice('c', 0),
    ]);
    expect(parts.map(item => item.fraction)).toEqual([0.5, 0.5]);
  });
});
