import type { GrowthIndicatorProps } from '@/components/analytics/GrowthIndicator';

const integers = new Intl.NumberFormat();
const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const percentages = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
});
const signedPercentages = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});
const signedCounts = new Intl.NumberFormat(undefined, {
  signDisplay: 'exceptZero',
});
const scanWord = (value: number) => (Math.abs(value) === 1 ? 'scan' : 'scans');

export const formatCount = (value: number) => integers.format(value);
export const formatNumber = (value: number) => numbers.format(value);
export const formatPercent = (fraction: number) => percentages.format(fraction);
export const formatScans = (value: number) =>
  `${formatCount(value)} ${scanWord(value)}`;

export function presentGrowth(
  comparison:
    | {
        current: { humanScans: number };
        previous: { humanScans: number };
        humanScanChangePct: number;
      }
    | undefined,
): {
  growth: GrowthIndicatorProps;
  description?: string;
} {
  if (!comparison) {
    return { growth: { direction: 'unavailable' } };
  }
  const current = comparison.current.humanScans;
  const previous = comparison.previous.humanScans;
  const delta = current - previous;
  if (previous === 0 && current > 0) {
    return {
      growth: { direction: 'unavailable', label: 'No baseline' },
      description: `${signedCounts.format(delta)} ${scanWord(delta)}`,
    };
  }
  const percent = comparison.humanScanChangePct;
  return {
    growth: {
      direction: delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral',
      label: signedPercentages.format(percent / 100),
    },
    description: `${signedCounts.format(delta)} ${scanWord(delta)}`,
  };
}
