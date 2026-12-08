import type { ChartSlice, ChartValue } from './chart.types';

export function finiteValue(value: number | null | undefined): ChartValue {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function chartDomain(
  values: readonly ChartValue[],
): [number, number] | null {
  let min = 0;
  let max = 0;
  let hasValue = false;
  for (const value of values) {
    if (value !== null) {
      hasValue = true;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return hasValue ? [min, min === max ? 1 : max] : null;
}

export function distributionData(data: readonly ChartSlice[]) {
  const entries = data.map(item => {
    const value = finiteValue(item.value);
    return { ...item, value: value !== null && value >= 0 ? value : null };
  });
  const positive = entries.flatMap(item =>
    item.value !== null && item.value > 0
      ? [{ ...item, value: item.value }]
      : [],
  );
  const max = positive.reduce(
    (largest, item) => Math.max(largest, item.value),
    0,
  );
  const weightTotal = positive.reduce((sum, item) => sum + item.value / max, 0);
  const parts = positive.map(item => ({
    ...item,
    fraction: item.value / max / weightTotal,
  }));
  return {
    entries,
    parts,
    hasValues: entries.some(item => item.value !== null),
  };
}

export function formatChartValue(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export function chartValueLabel(
  value: ChartValue,
  formatValue = formatChartValue,
) {
  return value === null ? 'Unavailable' : formatValue(value);
}
