import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StoreScanLogo } from '@/components/branding';
import { AppText } from '@/components/ui/AppText';
import { brand, spacing } from '@/theme';
import { ScreenContainer } from './ScreenContainer';

type Props = React.PropsWithChildren<{
  title: string;
  description: string;
}>;

export function AccountScreen({ title, description, children }: Props) {
  return (
    <ScreenContainer scroll contentStyle={styles.screen}>
      <View style={styles.content}>
        <View style={styles.brand}>
          <StoreScanLogo size={48} variant="mark" />
          <AppText variant="sectionTitle">{brand.name}</AppText>
        </View>
        <View style={styles.copy}>
          <AppText variant="screenTitle" accessibilityRole="header">
            {title}
          </AppText>
          <AppText tone="textSecondary">{description}</AppText>
        </View>
        {children}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 440,
    gap: spacing.lg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  copy: { gap: spacing.sm },
});
