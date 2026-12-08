import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowRight, Bell, ScanLine } from 'lucide-react-native';
import DatePicker from 'react-native-date-picker';
import { ChannelFilter } from '@/components/analytics/ChannelFilter';
import { ChannelLegend } from '@/components/analytics/ChannelLegend';
import {
  DateRangeFilter,
  type DateRange,
} from '@/components/analytics/DateRangeFilter';
import { InsightCard } from '@/components/analytics/InsightCard';
import { MetricCard } from '@/components/analytics/MetricCard';
import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { LineChart } from '@/components/charts/LineChart';
import { MultiLineChart } from '@/components/charts/MultiLineChart';
import { SegmentedBar } from '@/components/charts/SegmentedBar';
import { SparklineChart } from '@/components/charts/SparklineChart';
import { showAppToast } from '@/components/feedback/AppToast';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { AppHeader } from '@/components/layout/AppHeader';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { TwoColumnGrid } from '@/components/layout/TwoColumnGrid';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { AppSwitch } from '@/components/ui/AppSwitch';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Divider } from '@/components/ui/Divider';
import { FilterChip } from '@/components/ui/FilterChip';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SearchInput } from '@/components/ui/SearchInput';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  spacing,
  textVariants,
  type TextVariant,
  type ThemePreference,
} from '@/theme';
import {
  fixtureChannels,
  fixtureDistribution,
  fixtureSeries,
  fixtureTrend,
} from '../fixtures/component.fixtures';

const typographyExamples = Object.keys(textVariants).filter(
  (key): key is TextVariant => Object.hasOwn(textVariants, key),
);
const preferences: readonly ThemePreference[] = ['system', 'light', 'dark'];

function toast(title: string, tone: 'info' | 'success' | 'error' = 'info') {
  showAppToast({ title, tone, message: 'Component preview fixture' });
}

export function ComponentPreviewScreen({
  onBack,
}: { onBack?: () => void }) {
  const { theme, preference, setPreference } = useAppTheme();
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<DateRange>('7d');
  const [channel, setChannel] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [picker, setPicker] = useState(false);
  const [date, setDate] = useState(() => new Date());

  return (
    <ScreenContainer
      scroll
      edges={['top', 'left', 'right']}
      contentStyle={styles.screen}
    >
      <AppHeader
        title="Component preview"
        subtitle="Development fixtures"
        showBrand
        showThemeToggle
        onBack={onBack}
        actions={
          <IconButton
            icon={Bell}
            accessibilityLabel="Show a demo notification"
            onPress={() => toast('Notification')}
          />
        }
      />
      <SectionHeader title="Theme" />
      <View style={styles.row}>
        {preferences.map(option => (
          <FilterChip
            key={option}
            selected={preference === option}
            label={option[0].toUpperCase() + option.slice(1)}
            onPress={() => setPreference(option)}
          />
        ))}
      </View>

      <SectionHeader title="Typography" />
      <AppCard style={styles.group}>
        {typographyExamples.map(variant => (
          <AppText key={variant} variant={variant}>
            {variant}
          </AppText>
        ))}
      </AppCard>

      <SectionHeader title="Buttons, inputs and controls" />
      <View style={styles.row}>
        <AppButton
          label="Primary"
          leadingIcon={ScanLine}
          onPress={() => toast('Primary action', 'success')}
        />
        <AppButton
          label="Secondary"
          variant="secondary"
          onPress={() => toast('Secondary action')}
        />
        <AppButton
          label="Outline"
          variant="outline"
          trailingIcon={ArrowRight}
          onPress={() => toast('Outline action')}
        />
        <AppButton
          label="Ghost"
          variant="ghost"
          onPress={() => toast('Ghost action')}
        />
        <AppButton label="Loading" loading />
        <AppButton label="Disabled" disabled />
      </View>
      <AppInput
        label="Display name"
        placeholder="Store name"
        hint="Example field"
      />
      <AppInput
        label="Invalid value"
        defaultValue="?"
        error="Enter a name with at least two characters."
      />
      <SearchInput value={search} onChangeText={setSearch} />
      <AppSwitch
        label="Enable fixture option"
        value={enabled}
        onValueChange={setEnabled}
      />
      <Divider />
      <View style={styles.row}>
        <Avatar name="StoreScan Demo" />
        <StatusBadge label="Active" tone="success" />
        <StatusBadge label="Waiting" tone="warning" />
        <StatusBadge label="Error" tone="danger" />
        <StatusBadge label="Draft" />
      </View>

      <SectionHeader title="Cards and filters" />
      <TwoColumnGrid>
        <MetricCard
          label="Total scans"
          value={1248}
          description="Compared with last period"
          icon={ScanLine}
          growth={{ direction: 'positive', label: '12.5%' }}
        />
        <MetricCard
          label="Link visits"
          value={0}
          growth={{ direction: 'negative', label: '4.2%' }}
          onPress={() => toast('Metric selected')}
        />
        <MetricCard
          label="Review visits"
          value={34}
          growth={{ direction: 'neutral', label: '0%' }}
        />
        <MetricCard
          label="Attribution"
          value="—"
          growth={{ direction: 'unavailable' }}
        />
      </TwoColumnGrid>
      <AppCard variant="elevated">
        <AppText>Elevated card</AppText>
      </AppCard>
      <InsightCard
        title="Peak activity"
        description="Saturday has the highest total in this fixture."
      />
      <DateRangeFilter
        value={range}
        onChange={setRange}
        onCustomRangePress={() => setPicker(true)}
      />
      {range === 'custom' && (
        <AppText tone="textSecondary">
          Fixture date {date.toLocaleDateString()}
        </AppText>
      )}
      <ChannelFilter
        channels={fixtureChannels}
        value={channel}
        onChange={setChannel}
      />
      <ChannelLegend items={fixtureChannels} />

      <SectionHeader title="Charts" />
      <AppCard>
        <AreaChart label="Daily scans" data={fixtureTrend} />
      </AppCard>
      <AppCard>
        <LineChart
          label="Channel trend"
          data={fixtureTrend}
          color={fixtureChannels[0].color}
          onPointPress={id =>
            toast(fixtureTrend.find(point => point.id === id)?.label ?? id)
          }
        />
      </AppCard>
      <AppCard>
        <MultiLineChart
          label="Channel trends"
          categories={fixtureTrend}
          series={fixtureSeries}
        />
      </AppCard>
      <AppCard>
        <BarChart label="Daily volumes" data={fixtureTrend} />
      </AppCard>
      <AppCard>
        <DonutChart label="Channel distribution" data={fixtureDistribution} />
      </AppCard>
      <AppCard>
        <SparklineChart label="Compact trend" data={fixtureTrend} />
      </AppCard>
      <AppCard>
        <SegmentedBar label="Channel contribution" data={fixtureDistribution} />
      </AppCard>
      <AppCard style={styles.group}>
        <AppText variant="label">Goal progress</AppText>
        <ProgressBar label="Goal progress" value={42} />
      </AppCard>
      <AppCard>
        <LineChart label="Empty trend" data={[]} height={80} />
      </AppCard>
      <AppCard>
        <DonutChart
          label="Zero total"
          data={fixtureDistribution.map(item => ({ ...item, value: 0 }))}
          height={80}
        />
      </AppCard>

      <SectionHeader title="Feedback and overlays" />
      <SkeletonCard />
      <OfflineBanner />
      <LoadingState />
      <AppCard>
        <EmptyState
          title="No activity yet"
          description="New activity will appear here."
        />
      </AppCard>
      <AppCard>
        <ErrorState
          description="This is a preview fixture."
          onRetry={() => toast('Retry selected')}
        />
      </AppCard>
      <View style={styles.row}>
        <AppButton
          label="Open sheet"
          variant="outline"
          onPress={() => setSheet(true)}
        />
        <AppButton
          label="Success toast"
          variant="outline"
          onPress={() => toast('Changes saved', 'success')}
        />
        <AppButton
          label="Error toast"
          variant="outline"
          onPress={() => toast('Request failed', 'error')}
        />
      </View>
      <AppBottomSheet
        open={sheet}
        onDismiss={() => setSheet(false)}
        title="Example bottom sheet"
      >
        <AppText>
          Drag the handle, tap the backdrop, or close the sheet.
        </AppText>
        <AppButton label="Done" onPress={() => setSheet(false)} />
      </AppBottomSheet>
      {picker && (
        <DatePicker
          modal
          open
          date={date}
          mode="date"
          theme={theme.mode}
          onConfirm={selected => {
            setDate(selected);
            setRange('custom');
            setPicker(false);
          }}
          onCancel={() => setPicker(false)}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  group: { gap: spacing.sm },
});
