import React, { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import {
  Building2,
  CircleHelp,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Info,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
} from 'lucide-react-native';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { showAppToast } from '@/components/feedback/AppToast';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { AppBottomSheet } from '@/components/overlays/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import { FilterChip } from '@/components/ui/FilterChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getSettingsLinks } from '@/config/settings-links.config';
import { useAnalyticsOnline } from '@/features/analytics/hooks/useAnalyticsFilters';
import { canExportReport } from '@/features/reports/hooks/useReportExport';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { qrFiles } from '@/lib/native/qr-files';
import { useAppTheme } from '@/providers/ThemeProvider';
import { spacing } from '@/theme';
import { AccountProfileCard } from '../components/AccountProfileCard';
import { ReportExportForm } from '../components/ReportExportForm';
import { SettingsRow } from '../components/SettingsRow';
import {
  installedVersion,
  subscriptionStatus,
} from '../utils/settings-presentation';

const preferences = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

const sheetSnapPoints = ['76%', '90%'];

type Props = {
  onSignOut: () => void;
  onOpenCompany: () => void;
  onOpenSubscription: () => void;
};

export function SettingsScreen({
  onSignOut,
  onOpenCompany,
  onOpenSubscription,
}: Props) {
  const { preference, setPreference } = useAppTheme();
  const access = useVerifiedWorkspace();
  const online = useAnalyticsOnline();
  const [panel, setPanel] = useState<'report' | 'signOut' | null>(null);
  const confirmed = useRef(false);
  const details = access?.workspace.details;
  const native = qrFiles();
  const version = installedVersion(native?.versionName, native?.versionCode);
  const authorizedExport = canExportReport(access?.workspace);
  const openReport = authorizedExport && native?.canSaveFiles;
  const links = getSettingsLinks();
  const optionalRows = [
    { title: 'Help and support', url: links.support, icon: CircleHelp },
    { title: 'Privacy Policy', url: links.privacy, icon: Shield },
    { title: 'Terms of Service', url: links.terms, icon: FileText },
  ];
  const status = subscriptionStatus(details?.entitlements.status);
  const close = () => setPanel(null);
  const openInformation = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      showAppToast({ title: 'Could not open the link.', tone: 'error' });
    }
  };

  return (
    <ScreenContainer
      scroll
      edges={['left', 'right']}
      contentStyle={styles.content}
    >
      {access ? (
        <>
          {!online && (
            <OfflineBanner message="You’re offline. Showing your last verified workspace information." />
          )}
          <AccountProfileCard workspace={access.workspace} />
          <AppCard style={styles.card}>
            <SectionHeader title="Workspace" />
            <SettingsRow
              title="Company information"
              description="Business details and timezone"
              icon={Building2}
              onPress={onOpenCompany}
            />
            <Divider />
            <SettingsRow
              title="Subscription"
              icon={ClipboardList}
              trailing={<StatusBadge {...status} />}
              accessibilityLabel={`Subscription, ${status.label}`}
              onPress={onOpenSubscription}
            />
          </AppCard>
        </>
      ) : (
        <SkeletonCard label="Loading account information" />
      )}
      <AppCard style={styles.card}>
        <SectionHeader title="Appearance" />
        <View style={styles.options}>
          {preferences.map(({ value, label, icon }) => (
            <FilterChip
              key={value}
              label={label}
              icon={icon}
              selected={preference === value}
              onPress={() => setPreference(value)}
            />
          ))}
        </View>
      </AppCard>
      {authorizedExport && (
        <AppCard style={styles.card}>
          <SectionHeader title="Reports" />
          <SettingsRow
            title="Export analytics"
            icon={FileSpreadsheet}
            description={
              openReport
                ? 'Download a CSV report'
                : 'File export is unavailable in this build'
            }
            onPress={openReport ? () => setPanel('report') : undefined}
          />
        </AppCard>
      )}
      <AppCard style={styles.card}>
        <SectionHeader title="About and support" />
        {optionalRows.map(({ title, url, icon }) =>
          url ? (
            <React.Fragment key={title}>
              <SettingsRow
                title={title}
                icon={icon}
                onPress={() => openInformation(url)}
              />
              <Divider />
            </React.Fragment>
          ) : null,
        )}
        <SettingsRow
          title="App version"
          icon={Info}
          description={version ?? 'Not available'}
        />
      </AppCard>
      {access && (
        <AppButton
          label="Sign out"
          leadingIcon={LogOut}
          variant="outline"
          onPress={() => setPanel('signOut')}
        />
      )}
      <AppBottomSheet
        open={!!access && panel !== null}
        title={panel === 'report' ? 'Export analytics' : 'Sign out?'}
        onDismiss={close}
        snapPoints={sheetSnapPoints}
      >
        {panel === 'report' && openReport && (
          <ReportExportForm onDismiss={close} />
        )}
        {panel === 'signOut' && (
          <>
            <AppText tone="textSecondary">
              You’ll need to sign in again to access your workspace and
              analytics.
            </AppText>
            <AppButton label="Cancel" variant="outline" onPress={close} />
            <AppButton
              label="Confirm sign out"
              leadingIcon={LogOut}
              variant="danger"
              onPress={() => {
                if (confirmed.current) return;
                confirmed.current = true;
                close();
                return onSignOut();
              }}
            />
          </>
        )}
      </AppBottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  card: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
