import React from 'react';
import { CartesianPlot } from './CartesianPlot';
import type { MultiLineChartProps } from './chart.types';

export function MultiLineChart(props: MultiLineChartProps) {
  return <CartesianPlot {...props} kind="line" />;
}
