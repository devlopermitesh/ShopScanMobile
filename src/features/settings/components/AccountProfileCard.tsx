import React from 'react';
import { StyleSheet, View } from 'react-native';
import { User } from 'lucide-react-native';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Divider } from '@/components/ui/Divider';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius, spacing } from '@/theme';
import { accountPresentation } from '../utils/settings-presentation';

const avatarSize = 54;

export function AccountProfileCard({
  workspace,
}: {
  workspace: VerifiedWorkspace;
}) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { name, email, imageUrl, role, companyName } =
    accountPresentation(workspace);
  return (
    <AppCard style={styles.card}>
      <View style={styles.profile}>
        {name || imageUrl ? (
          <Avatar
            name={name ?? 'Account'}
            imageUrl={imageUrl}
            size={avatarSize}
          />
        ) : (
          <View
            style={[styles.avatar, { backgroundColor: colors.primarySoft }]}
          >
            <User size={22} color={colors.accentText} />
          </View>
        )}
        <View style={styles.info}>
          <AppText variant="sectionTitle">
            {name ?? 'Signed-in account'}
          </AppText>
          {email && (
            <AppText variant="bodySmall" tone="textSecondary">
              {email}
            </AppText>
          )}
          {role && (
            <AppText variant="caption" tone="textSecondary">
              {role}
            </AppText>
          )}
        </View>
      </View>
      {companyName && (
        <>
          <Divider />
          <View style={styles.info}>
            <AppText variant="caption" tone="textSecondary">
              Business
            </AppText>
            <AppText variant="label">{companyName}</AppText>
          </View>
        </>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.smd },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.smd },
  info: { flex: 1, gap: spacing.xs },
  avatar: {
    width: avatarSize,
    height: avatarSize,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
