import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { ChannelLegend } from '@/components/analytics/ChannelLegend';
import type { ChannelOption } from '@/components/analytics/channels';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { SearchInput } from '@/components/ui/SearchInput';
import { AnalyticsFilters } from '@/features/analytics/components/AnalyticsFilters';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import {
  useFiltersStore,
  type StoreLeaderboardSort,
} from '@/store/filters.store';
import { spacing } from '@/theme';
import { storeSearchMaxLength } from '../schemas/stores-analytics.schema';

const sortLabels = {
  most: 'Most scans',
  least: 'Least scans',
  fastest: 'Fastest growing',
} satisfies Record<StoreLeaderboardSort, string>;

const sortOrder = ['most', 'least', 'fastest'] as const;

type Props = {
  timezone: string;
  channels: readonly ChannelOption[];
  legend: readonly ChannelOption[];
  selectedChannel: string;
  search: string;
  sort: StoreLeaderboardSort;
  loaded: number;
};

export function StoreLeaderboardFilters({
  timezone,
  channels,
  legend,
  selectedChannel,
  search,
  sort,
  loaded,
}: Props) {
  const setSearch = useFiltersStore(state => state.setStoreSearch);
  const setSort = useFiltersStore(state => state.setStoreSort);
  const [sortOpen, setSortOpen] = useState(false);

  return (
    <View style={styles.header}>
      <AnalyticsFilters
        timezone={timezone}
        channels={channels}
        selectedChannel={selectedChannel}
      />
      <SearchInput
        accessibilityLabel="Search stores by name or city"
        placeholder="Search stores"
        maxLength={storeSearchMaxLength}
        autoCorrect={false}
        value={search}
        onChangeText={setSearch}
      />
      <AppButton
        label={`Sort: ${sortLabels[sort]}`}
        variant="outline"
        trailingIcon={ChevronDown}
        style={styles.sort}
        accessibilityState={{ expanded: sortOpen }}
        onPress={() => setSortOpen(true)}
      />
      <AppBottomSheet
        open={sortOpen}
        onDismiss={() => setSortOpen(false)}
        title="Sort stores"
      >
        {sortOrder.map(option => (
          <AppButton
            key={option}
            label={sortLabels[option]}
            variant={option === sort ? 'primary' : 'outline'}
            accessibilityState={{ selected: option === sort }}
            onPress={() => {
              setSort(option);
              setSortOpen(false);
            }}
          />
        ))}
      </AppBottomSheet>
      {loaded > 0 && (
        <AppText
          variant="caption"
          tone="textSecondary"
          accessibilityLiveRegion="polite"
        >
          {`${formatCount(loaded)} ${loaded === 1 ? 'store' : 'stores'} loaded`}
        </AppText>
      )}
      {legend.length > 0 && <ChannelLegend items={legend} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  sort: { justifyContent: 'space-between' },
});
