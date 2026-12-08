import React from 'react';
import { SingleSeriesPlot } from './CartesianPlot';
import type { SingleSeriesChartProps } from './chart.types';

export function SparklineChart(props: SingleSeriesChartProps) {
  return <SingleSeriesPlot {...props} kind="sparkline" />;
}
