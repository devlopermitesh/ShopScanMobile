import React, { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ChannelLegend } from '@/components/analytics/ChannelLegend';
import { AreaChart } from '@/components/charts/AreaChart';
import { MultiLineChart } from '@/components/charts/MultiLineChart';
import type {
  ChartCategory,
  ChartPoint,
  ChartSeries,
} from '@/components/charts/chart.types';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import {
  formatCount,
  formatScans,
} from '@/features/analytics/utils/analytics-format';
import { formatCalendarDate } from '@/features/analytics/utils/calendar';
import { spacing } from '@/theme';

type Props = {
  calendar: readonly ChartCategory[];
  multiSeries: readonly ChartSeries[];
  daily: readonly ChartPoint[];
  periodLabel: string;
};

function ScanTrend({ calendar, multiSeries, daily, periodLabel }: Props) {
  const [pointId, setPointId] = useState<string>();
  const isMulti = multiSeries.length > 0;
  const categories = isMulti ? calendar : daily;
  const match = categories.findIndex(item => item.id === pointId);
  const index = match >= 0 ? match : categories.length - 1;
  const category = categories[index];
  const title = isMulti ? 'Channels over time' : 'Daily scans';
  const chartProps = {
    label: title,
    showTitle: false,
    selectedPointId: category?.id,
    onPlotPointPress: setPointId,
    formatValue: formatCount,
  };

  return (
    <AppCard style={styles.section}>
      <SectionHeader title={title} subtitle={periodLabel} />
      {isMulti ? (
        <MultiLineChart
          {...chartProps}
          categories={calendar}
          series={multiSeries}
          showLegend={false}
        />
      ) : daily.length ? (
        <AreaChart {...chartProps} data={daily} seriesLabel="Human scans" />
      ) : (
        <AppText tone="textSecondary">
          Daily trend is unavailable for this selection.
        </AppText>
      )}
      {category && (
        <>
          <View style={styles.controls}>
            <IconButton
              icon={ChevronLeft}
              accessibilityLabel="Previous scan date"
              disabled={index <= 0}
              onPress={() => setPointId(categories[index - 1]?.id)}
            />
            <AppText
              align="center"
              accessibilityLiveRegion="polite"
              style={styles.date}
            >
              {formatCalendarDate(category.id, true)}
              {!isMulti &&
                (daily[index]?.value != null
                  ? ` · ${formatScans(daily[index].value)}`
                  : ' · Unavailable')}
            </AppText>
            <IconButton
              icon={ChevronRight}
              accessibilityLabel="Next scan date"
              disabled={index >= categories.length - 1}
              onPress={() => setPointId(categories[index + 1]?.id)}
            />
          </View>
          {isMulti && (
            <ChannelLegend
              items={multiSeries.map(({ id, label, color, values }) => {
                const count = values[category.id];
                return {
                  id,
                  label,
                  color,
                  valueLabel:
                    count == null ? 'Unavailable' : formatScans(count),
                };
              })}
            />
          )}
        </>
      )}
    </AppCard>
  );
}

export const StoreScanTrendSection = memo(ScanTrend);

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  date: { flex: 1 },
});
