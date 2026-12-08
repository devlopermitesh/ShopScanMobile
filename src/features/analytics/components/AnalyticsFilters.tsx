import React, { useState } from 'react';
import DatePicker from 'react-native-date-picker';
import { StyleSheet, View } from 'react-native';
import { ChannelFilter } from '@/components/analytics/ChannelFilter';
import { DateRangeFilter } from '@/components/analytics/DateRangeFilter';
import type { ChannelOption } from '@/components/analytics/channels';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/providers/ThemeProvider';
import { useFiltersStore } from '@/store/filters.store';
import { spacing } from '@/theme';
import {
  customRangeSchema,
  type AnalyticsDateRange,
} from '../schemas/analytics-filters.schema';
import {
  addCalendarDays,
  calendarDate,
  calendarKey,
  formatCalendarDate,
  todayInTimezone,
} from '../utils/calendar';

type Props = {
  timezone: string;
  channels: readonly ChannelOption[];
  selectedChannel: string;
};

export function AnalyticsFilters(props: Props) {
  const range = useFiltersStore(state => state.analyticsRange);
  const committed = useFiltersStore(state => state.customRange);
  const setRange = useFiltersStore(state => state.setAnalyticsRange);
  const setChannel = useFiltersStore(state => state.setSelectedChannel);
  const applyRange = useFiltersStore(state => state.applyCustomRange);
  return (
    <AnalyticsFilterControls
      {...props}
      range={range}
      committed={committed}
      onPreset={setRange}
      onChannel={setChannel}
      onCustom={applyRange}
    />
  );
}

type DateBounds = { from: string; to: string };
type DateControlsProps = {
  timezone: string;
  range: AnalyticsDateRange['range'];
  committed: DateBounds | null;
  onPreset: (value: Exclude<AnalyticsDateRange['range'], 'custom'>) => void;
  onCustom: (dates: DateBounds) => void;
  inlineCustom?: boolean;
  disabled?: boolean;
  onEditingChange?: (editing: boolean) => void;
};

export function AnalyticsFilterControls({
  channels,
  selectedChannel,
  onChannel,
  disabled,
  ...dateProps
}: Props & DateControlsProps & { onChannel: (value: string) => void }) {
  return (
    <View style={styles.filters}>
      <AnalyticsDateControls {...dateProps} disabled={disabled} />
      <ChannelFilter
        channels={channels}
        allLabel="All"
        value={selectedChannel === 'all' ? null : selectedChannel}
        onChange={id => {
          if (!disabled) onChannel(id ?? 'all');
        }}
        disabled={disabled}
      />
    </View>
  );
}

export function AnalyticsDateControls({
  timezone,
  range,
  committed,
  onPreset,
  onCustom,
  inlineCustom = false,
  disabled,
  onEditingChange,
}: DateControlsProps) {
  const { theme } = useAppTheme();
  const [draft, setDraft] = useState({ start: '', end: '' });
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);

  const openCustom = () => {
    const today = todayInTimezone(timezone);
    setDraft(
      committed
        ? { start: committed.from, end: addCalendarDays(committed.to, -1) }
        : { start: addCalendarDays(today, -29), end: today },
    );
    setOpen(true);
    onEditingChange?.(true);
  };
  const dismiss = () => {
    setPicking(null);
    setOpen(false);
    onEditingChange?.(false);
  };
  const validated = customRangeSchema.safeParse(draft);
  const customEditor =
    open && draft.start ? (
      <>
        <AppButton
          label={`Start date · ${formatCalendarDate(draft.start, true)}`}
          variant="outline"
          onPress={() => setPicking('start')}
        />
        <AppButton
          label={`End date · ${formatCalendarDate(draft.end, true)}`}
          variant="outline"
          onPress={() => setPicking('end')}
        />
        {!validated.success && (
          <AppText tone="danger" accessibilityRole="alert">
            Choose an end date on or after the start date and a range of up to
            366 days.
          </AppText>
        )}
        <AppButton
          label="Apply"
          disabled={!validated.success}
          onPress={() => {
            if (validated.success) {
              onCustom(validated.data);
              dismiss();
            }
          }}
        />
        <AppButton label="Cancel" variant="ghost" onPress={dismiss} />
      </>
    ) : null;

  return (
    <View style={styles.filters}>
      <DateRangeFilter
        value={range}
        disabled={disabled}
        onChange={value => {
          if (value !== 'custom') {
            dismiss();
            onPreset(value);
          }
        }}
        onCustomRangePress={openCustom}
      />
      {range === 'custom' && committed && (
        <AppText tone="textSecondary" variant="caption">
          {`${formatCalendarDate(committed.from, true)} – ${formatCalendarDate(
            addCalendarDays(committed.to, -1),
            true,
          )}`}
        </AppText>
      )}
      {inlineCustom ? (
        customEditor
      ) : (
        <AppBottomSheet
          open={open}
          onDismiss={dismiss}
          title="Custom date range"
        >
          {customEditor}
        </AppBottomSheet>
      )}
      {picking && (
        <DatePicker
          modal
          open
          mode="date"
          theme={theme.mode}
          timeZoneOffsetInMinutes={0}
          date={calendarDate(draft[picking])}
          onConfirm={date => {
            setDraft(previous => ({
              ...previous,
              [picking]: calendarKey(date),
            }));
            setPicking(null);
          }}
          onCancel={() => setPicking(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ filters: { gap: spacing.smd } });
