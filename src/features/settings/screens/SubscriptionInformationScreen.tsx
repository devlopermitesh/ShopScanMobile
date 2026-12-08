import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatCount } from '@/features/analytics/utils/analytics-format';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { spacing } from '@/theme';
import { SettingsRow } from '../components/SettingsRow';
import {
  formatSubscriptionDate,
  subscriptionStatus,
} from '../utils/settings-presentation';

export function SubscriptionInformationScreen() {
  const access = useVerifiedWorkspace();
  const entitlement = access?.workspace.details?.entitlements;
  const timezone = access?.workspace.timezone ?? 'UTC';
  const periodEnd =
    entitlement?.currentPeriodEnd &&
    formatSubscriptionDate(entitlement.currentPeriodEnd, timezone);
  const trialEnd =
    entitlement?.trialEndsAt &&
    formatSubscriptionDate(entitlement.trialEndsAt, timezone);
  return (
    <ScreenContainer
      scroll
      edges={['left', 'right']}
      contentStyle={styles.content}
    >
      {!access ? (
        <SkeletonCard label="Loading subscription information" />
      ) : entitlement ? (
        <>
          <AppCard style={styles.card}>
            <SectionHeader title="Current subscription" />
            <View style={styles.states}>
              <StatusBadge {...subscriptionStatus(entitlement.status)} />
              <StatusBadge
                label={
                  entitlement.hasAccess
                    ? 'Workspace access enabled'
                    : 'Workspace access unavailable'
                }
                tone={entitlement.hasAccess ? 'success' : 'neutral'}
              />
            </View>
            {!!trialEnd && entitlement.status === 'TRIALING' && (
              <SettingsRow title="Trial ends" description={trialEnd} />
            )}
            {!!periodEnd && (
              <SettingsRow
                title="Current period ends"
                description={periodEnd}
              />
            )}
          </AppCard>
          <AppCard style={styles.card}>
            <SectionHeader title="Plan limits and capabilities" />
            <SettingsRow
              title="Store limit"
              description={formatCount(entitlement.capabilities.limits.stores)}
            />
            <Divider />
            <SettingsRow
              title="Custom channels"
              description={
                entitlement.capabilities.features.customChannels
                  ? 'Included'
                  : 'Unavailable on this plan'
              }
            />
          </AppCard>
        </>
      ) : (
        <AppCard>
          <AppText tone="textSecondary">
            Subscription information is unavailable.
          </AppText>
        </AppCard>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  card: { gap: spacing.sm },
  states: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
