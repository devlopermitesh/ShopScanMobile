import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/providers/ThemeProvider';
import { radius } from '@/theme';
import { AppText } from './AppText';

export type AvatarProps = { name: string; imageUrl?: string; size?: number };

export function Avatar({ name, imageUrl, size = 40 }: AvatarProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const [failedUrl, setFailedUrl] = useState<string>();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => Array.from(word)[0])
      .join('')
      .toLocaleUpperCase() || '?';
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.avatar,
        { width: size, height: size, backgroundColor: colors.primarySoft },
      ]}
    >
      {imageUrl && imageUrl !== failedUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <AppText variant="label" tone="accentText" maxFontSizeMultiplier={1.3}>
          {initials}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
});
