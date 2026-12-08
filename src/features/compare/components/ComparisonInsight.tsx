import React from 'react';
import { Info } from 'lucide-react-native';
import { InsightCard } from '@/components/analytics/InsightCard';
import type { CompareResponse } from '../schemas/compare.schema';
import { comparisonInsight } from '../utils/compare.mapper';

export type ComparisonInsightProps = {
  left: CompareResponse['left'];
  right: CompareResponse['right'];
};

export function ComparisonInsight({ left, right }: ComparisonInsightProps) {
  return (
    <InsightCard
      icon={Info}
      title="Comparison insight"
      description={comparisonInsight(left, right)}
    />
  );
}
