import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { matchFont } from '@shopify/react-native-skia';
import { Area, Bar, CartesianChart, Line, Scatter } from 'victory-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing, textVariants } from '@/theme';
import { ChartContainer } from './ChartContainer';
import { ChartControls } from './ChartControls';
import {
  chartDomain,
  chartValueLabel,
  finiteValue,
  formatChartValue,
} from './chart-data';
import type {
  MultiLineChartProps,
  ChartValue,
  ChartSeries,
  SingleSeriesChartProps,
} from './chart.types';

type SeriesKey = `series${number}`;
type PlotDatum = { position: number } & Partial<Record<SeriesKey, ChartValue>>;
type PlotKind = 'area' | 'line' | 'bar' | 'sparkline';

type CartesianPlotProps = MultiLineChartProps & { kind: PlotKind };

export function CartesianPlot({
  kind,
  categories,
  series,
  label,
  height = kind === 'sparkline' ? 56 : 200,
  accessibilitySummary,
  formatValue = formatChartValue,
  onPointPress,
  showTitle,
  showLegend = true,
  onPlotPointPress,
  selectedPointId,
}: CartesianPlotProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [plotWidth, setPlotWidth] = useState(0);
  const bounds = useRef<{ left: number; right: number } | null>(null);
  const selectedIndex = categories.findIndex(
    item => item.id === selectedPointId,
  );
  const compact = kind === 'sparkline';
  const font = compact
    ? undefined
    : matchFont({ fontSize: textVariants.caption.fontSize * fontScale });
  const plottedSeries = series.map(
    (item, index): typeof item & { key: SeriesKey } => ({
      ...item,
      key: `series${index}`,
    }),
  );
  const rows = categories.map(({ id }, position) => {
    const item: PlotDatum = { position };
    for (const entry of plottedSeries) {
      item[entry.key] = finiteValue(
        Object.hasOwn(entry.values, id) ? entry.values[id] : null,
      );
    }
    return item;
  });
  const domain = chartDomain(
    rows.flatMap(row => plottedSeries.map(entry => row[entry.key] ?? null)),
  );
  const seriesStats = plottedSeries.map(entry => {
    const values = rows.flatMap(row => {
      const value = row[entry.key];
      return value == null ? [] : [value];
    });
    const valueLabel = values.length
      ? `Latest available ${formatValue(values[values.length - 1])}`
      : 'Unavailable';
    return { ...entry, values, valueLabel };
  });
  const summary =
    accessibilitySummary ??
    [
      label,
      ...seriesStats.map(({ label: seriesName, values, valueLabel }) => {
        if (!values.length) {
          return `${seriesName} unavailable`;
        }
        const [min, max] = values.reduce(
          ([low, high], value) => [Math.min(low, value), Math.max(high, value)],
          [values[0], values[0]],
        );
        return `${seriesName}, ${values.length} of ${
          rows.length
        } values, range ${formatValue(min)} to ${formatValue(
          max,
        )}, ${valueLabel}`;
      }),
    ].join('. ');
  const categoriesForControls = onPointPress
    ? categories.map((category, index) => ({
        id: category.id,
        label: [
          category.label,
          ...plottedSeries.map(
            entry =>
              `${entry.label}: ${chartValueLabel(
                rows[index][entry.key] ?? null,
                formatValue,
              )}`,
          ),
        ].join(', '),
      }))
    : undefined;

  const maxTicks = Math.max(
    1,
    Math.min(5, Math.floor(plotWidth / (80 * fontScale))),
  );
  const tickCount = Math.min(maxTicks, rows.length);
  const tickValues = Array.from({ length: tickCount }, (_, index) =>
    tickCount === 1
      ? rows.length - 1
      : Math.round((index * (rows.length - 1)) / (tickCount - 1)),
  );
  const formatAxisLabel = (position: number) => {
    const text = categories[position]?.label ?? '';
    const width = Math.max(
      24,
      plotWidth / Math.max(1, tickCount) - 2 * spacing.md,
    );
    if (!font || font.measureText(text).width <= width) {
      return text;
    }
    const characters = Array.from(text);
    while (
      characters.length > 1 &&
      font.measureText(`${characters.join('')}…`).width > width
    ) {
      characters.pop();
    }
    return `${characters.join('')}…`;
  };
  const xBounds: [number, number] =
    kind === 'bar' || rows.length === 1
      ? [-0.5, rows.length - 0.5]
      : [0, rows.length - 1];

  return (
    <ChartContainer
      label={label}
      showTitle={showTitle}
      summary={summary}
      height={
        compact
          ? height
          : height +
            Math.ceil(
              textVariants.caption.lineHeight * Math.max(0, fontScale - 1),
            )
      }
      emptyMessage={domain ? undefined : 'No data available'}
      legend={compact || !showLegend ? undefined : seriesStats}
      controls={
        onPointPress && categoriesForControls?.length ? (
          <ChartControls items={categoriesForControls} onPress={onPointPress} />
        ) : undefined
      }
    >
      {domain && (
        <View
          style={styles.plot}
          onLayout={event => setPlotWidth(event.nativeEvent.layout.width)}
        >
          <CartesianChart<PlotDatum, 'position', SeriesKey>
            data={rows}
            xKey="position"
            onChartBoundsChange={next => {
              bounds.current = next;
            }}
            yKeys={plottedSeries.map(entry => entry.key)}
            padding={
              compact
                ? spacing.xs
                : {
                    left: spacing.smd,
                    right: spacing.md,
                    top: spacing.sm,
                    bottom: spacing.xs,
                  }
            }
            domain={{ x: xBounds, y: domain }}
            xAxis={
              compact
                ? undefined
                : {
                    font,
                    labelColor: colors.textSecondary,
                    lineColor: colors.border,
                    tickValues,
                    formatXLabel: formatAxisLabel,
                  }
            }
            yAxis={
              compact
                ? undefined
                : [
                    {
                      font,
                      labelColor: colors.textSecondary,
                      lineColor: colors.border,
                      tickCount: 4,
                      formatYLabel: value =>
                        value == null ? '' : formatValue(value),
                    },
                  ]
            }
          >
            {({ points, chartBounds, yScale }) =>
              plottedSeries.map(({ id, key, color }) => {
                const seriesPoints = points[key];
                if (kind === 'bar') {
                  return (
                    <Bar
                      key={id}
                      points={seriesPoints}
                      chartBounds={chartBounds}
                      barWidth={Math.min(
                        40,
                        ((chartBounds.right - chartBounds.left) / rows.length) *
                          0.65,
                      )}
                      color={color}
                    />
                  );
                }
                const isolated = seriesPoints.filter(
                  (point, index) =>
                    point.y != null &&
                    seriesPoints[index - 1]?.y == null &&
                    seriesPoints[index + 1]?.y == null,
                );
                const selected = seriesPoints[selectedIndex];
                return (
                  <React.Fragment key={id}>
                    {kind === 'area' && (
                      <Area
                        points={seriesPoints}
                        y0={yScale(0)}
                        color={color}
                        opacity={0.16}
                        connectMissingData={false}
                      />
                    )}
                    <Line
                      points={seriesPoints}
                      color={color}
                      strokeWidth={2}
                      connectMissingData={false}
                    />
                    {isolated.length > 0 && (
                      <Scatter points={isolated} color={color} radius={3} />
                    )}
                    {selected?.y != null && (
                      <Scatter points={[selected]} color={color} radius={5} />
                    )}
                  </React.Fragment>
                );
              })
            }
          </CartesianChart>
          {onPlotPointPress && (
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={({ nativeEvent }) => {
                const plot = bounds.current;
                if (!plot || plot.right <= plot.left) {
                  return;
                }
                const position =
                  (nativeEvent.locationX - plot.left) /
                  (plot.right - plot.left);
                const index = Math.min(
                  rows.length - 1,
                  Math.max(
                    0,
                    Math.round(
                      position * (xBounds[1] - xBounds[0]) + xBounds[0],
                    ),
                  ),
                );
                const category = categories[index];
                if (category) {
                  onPlotPointPress(category.id);
                }
              }}
            />
          )}
        </View>
      )}
    </ChartContainer>
  );
}

export function SingleSeriesPlot({
  data,
  color,
  seriesLabel,
  kind,
  ...props
}: SingleSeriesChartProps & { kind: PlotKind }) {
  const {
    theme: { colors },
  } = useAppTheme();
  const series: ChartSeries = {
    id: 'value',
    label: seriesLabel ?? props.label,
    color: color ?? colors.primary,
    values: Object.fromEntries(data.map(point => [point.id, point.value])),
  };
  return (
    <CartesianPlot {...props} kind={kind} categories={data} series={[series]} />
  );
}

const styles = StyleSheet.create({ plot: { flex: 1 } });
