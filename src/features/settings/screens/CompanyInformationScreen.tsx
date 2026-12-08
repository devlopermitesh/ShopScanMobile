import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { SkeletonCard } from '@/components/feedback/SkeletonCard';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import { useVerifiedWorkspace } from '@/features/workspace/components/VerifiedWorkspaceContext';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { SettingsRow } from '../components/SettingsRow';
import { accountPresentation } from '../utils/settings-presentation';

export function CompanyInformationScreen() {
  const access = useVerifiedWorkspace();
  const {
    theme: { colors },
  } = useAppTheme();
  const { companyName, role } = accountPresentation(access?.workspace);
  return (
    <ScreenContainer scroll edges={['left', 'right']}>
      {!access ? (
        <SkeletonCard label="Loading company information" />
      ) : (
        <AppCard style={styles.card}>
          <View style={styles.heading}>
            <View
              style={[styles.icon, { backgroundColor: colors.primarySoft }]}
            >
              <Building2 size={24} color={colors.accentText} />
            </View>
            <AppText variant="sectionTitle" align="center">
              {companyName ?? 'Company information unavailable'}
            </AppText>
          </View>
          <Divider />
          <SettingsRow
            title="Timezone"
            description={access.workspace.timezone}
          />
          {role && (
            <>
              <Divider />
              <SettingsRow title="Your role" description={role} />
            </>
          )}
        </AppCard>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  heading: { alignItems: 'center', gap: spacing.smd },
  icon: { padding: spacing.md, borderRadius: radius.md },
});
