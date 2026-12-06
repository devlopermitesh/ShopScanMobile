import React from 'react';
import {Image, ImageStyle, StyleProp, StyleSheet} from 'react-native';

type StoreScanLogoProps = {
  size?: number;
  style?: StyleProp<ImageStyle>;
  variant?: 'mark' | 'white';
  accessibilityLabel?: string;
};

const logoSources = {
  mark: require('../../assets/branding/storescan-logo-mark.png'),
  white: require('../../assets/branding/storescan-logo-white.png'),
};

export function StoreScanLogo({
  size = 120,
  style,
  variant = 'white',
  accessibilityLabel = 'StoreScan logo',
}: StoreScanLogoProps) {
  return (
    <Image
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      source={logoSources[variant]}
      resizeMode="contain"
      style={[styles.logo, {width: size, height: size}, style]}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    flexShrink: 0,
  },
});
