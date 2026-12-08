import React, { memo, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { AreaChart } from '@/components/charts/AreaChart';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { spacing } from '@/theme';
import type { Overview } from '../schemas/overview.schema';
import {
  addCalendarDays,
  formatCalendarDate,
} from '@/features/analytics/utils/calendar';
import {
  dailyPoints,
  formatCount,
  formatNumber,
  formatScans,
} from '../utils/overview-presentation';

export const DailyScansSection = memo(function DailyScans({
  data,
}: {
  data: Overview;
}) {
  const points = useMemo(() => dailyPoints(data), [data]);
  const [pointId, setPointId] = useState<string>();
  const selectedIndex = points.findIndex(point => point.id === pointId);
  const index = selectedIndex >= 0 ? selectedIndex : points.length - 1;
  const selected = points[index];
  const start = formatCalendarDate(data.period.from);
  const end = formatCalendarDate(addCalendarDays(data.period.to, -1));
  const period = start === end ? start : `${start} – ${end}`;
  const average =
    points.length && points.every(point => point.value !== null)
      ? ` · Avg ${formatNumber(data.totals.humanScans / points.length)}/day`
      : '';
  const selection =
    selected &&
    `${formatCalendarDate(selected.id, true)} · ${
      selected.value === null ? 'Unavailable' : formatScans(selected.value)
    }`;

  return (
    <AppCard style={styles.card}>
      <SectionHeader title="Daily scans" subtitle={period + average} />
      {selected && (
        <View style={styles.controls}>
          <IconButton
            icon={ChevronLeft}
            accessibilityLabel="Previous scan date"
            disabled={index <= 0}
            onPress={() => setPointId(points[index - 1]?.id)}
          />
          <AppText
            align="center"
            accessibilityLiveRegion="polite"
            style={styles.selection}
          >
            {selection}
          </AppText>
          <IconButton
            icon={ChevronRight}
            accessibilityLabel="Next scan date"
            disabled={index >= points.length - 1}
            onPress={() => setPointId(points[index + 1]?.id)}
          />
        </View>
      )}
      <AreaChart
        label="Daily scan trend"
        showTitle={false}
        seriesLabel="Scans"
        height={250}
        data={points}
        selectedPointId={selected?.id}
        onPlotPointPress={setPointId}
        formatValue={formatCount}
        accessibilitySummary={`Daily scan chart. ${period}. ${formatScans(
          data.totals.humanScans,
        )} in the period. Use the day controls for individual values.`}
      />
    </AppCard>
  );
});

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  selection: { flex: 1 },
});
