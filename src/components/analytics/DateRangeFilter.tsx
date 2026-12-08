import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { spacing } from '@/theme';
import { FilterChip } from '../ui/FilterChip';

export type DateRange = 'today' | '7d' | '30d' | 'custom';
export type DateRangeFilterProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
  onCustomRangePress?: () => void;
  disabled?: boolean;
};

const options = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'custom', label: 'Custom' },
] as const;

export function DateRangeFilter({
  value,
  onChange,
  onCustomRangePress,
  disabled,
}: DateRangeFilterProps) {
  return (
    <View style={styles.row}>
      {options.map(option => (
        <FilterChip
          key={option.value}
          label={option.label}
          disabled={disabled}
          selected={value === option.value}
          icon={option.value === 'custom' ? CalendarDays : undefined}
          onPress={() => {
            if (option.value === 'custom' && onCustomRangePress) {
              onCustomRangePress();
            } else {
              onChange(option.value);
            }
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
