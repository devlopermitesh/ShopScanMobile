import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import { InsightCard } from '@/components/analytics/InsightCard';
import { AppButton } from '@/components/ui/AppButton';
import { formatScans } from '@/features/analytics/utils/analytics-format';
import type { ChannelAnalytics } from '../schemas/channel-analytics.schema';

export function ChannelHighlights({
  data,
  onOpenStore,
}: {
  data: ChannelAnalytics;
  onOpenStore: (storeId: string) => void;
}) {
  const { bestStore, lowestStore } = data;
  if (!bestStore && !lowestStore) {
    return null;
  }
  return (
    <>
      {bestStore && (
        <InsightCard
          icon={ArrowUpRight}
          title="Most recorded scans"
          description={`${bestStore.storeName} · ${formatScans(
            bestStore.humanScans,
          )}`}
          action={
            <AppButton
              label="View store"
              accessibilityLabel={`View ${bestStore.storeName}`}
              variant="ghost"
              onPress={() => onOpenStore(bestStore.storeId)}
            />
          }
        />
      )}
      {lowestStore && lowestStore.storeId !== bestStore?.storeId && (
        <InsightCard
          icon={ArrowDownRight}
          title="Lowest recorded scans"
          description={`${lowestStore.storeName} · ${formatScans(
            lowestStore.humanScans,
          )} · Among stores with human scans`}
          action={
            <AppButton
              label="View store"
              accessibilityLabel={`View ${lowestStore.storeName}`}
              variant="ghost"
              onPress={() => onOpenStore(lowestStore.storeId)}
            />
          }
        />
      )}
    </>
  );
}
