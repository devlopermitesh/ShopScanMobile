import React from 'react';
import { SingleSeriesPlot } from './CartesianPlot';
import type { SingleSeriesChartProps } from './chart.types';

export function BarChart(props: SingleSeriesChartProps) {
  return <SingleSeriesPlot {...props} kind="bar" />;
}
