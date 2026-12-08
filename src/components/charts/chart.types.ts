import type { ChannelColor } from '../analytics/channels';

export type ChartValue = number | null;
export type ChartCategory = { id: string; label: string };
export type ChartPoint = ChartCategory & { value: ChartValue };
export type ChartSeries = ChannelColor & {
  values: Readonly<Record<string, ChartValue | undefined>>;
};
export type ChartSlice = ChannelColor & { value: ChartValue };

export type ChartOptions = {
  label: string;
  height?: number;
  accessibilitySummary?: string;
};
export type CartesianChartOptions = ChartOptions & {
  formatValue?: (value: number) => string;
  onPointPress?: (id: string) => void;
  showTitle?: boolean;
  showLegend?: boolean;
  onPlotPointPress?: (id: string) => void;
  selectedPointId?: string;
};
export type SingleSeriesChartProps = CartesianChartOptions & {
  data: readonly ChartPoint[];
  color?: string;
  seriesLabel?: string;
};
export type MultiLineChartProps = CartesianChartOptions & {
  categories: readonly ChartCategory[];
  series: readonly ChartSeries[];
};
export type DistributionChartProps = ChartOptions & {
  data: readonly ChartSlice[];
  formatValue?: (value: number) => string;
  onSlicePress?: (id: string) => void;
  centerLabel?: string;
  formatSliceValue?: (value: number, total: number) => string;
};
