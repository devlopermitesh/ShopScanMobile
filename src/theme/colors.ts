export const colors = {
  brandPrimary: '#F2643B',
  brandBackground: '#F2643B',
  textOnBrand: '#FFFFFF',
  textOnBrandMuted: 'rgba(255, 255, 255, 0.88)',
  surface: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
} as const;

export type AppColors = typeof colors;

export const channelColors = {
  instagram: '#E62967',
  facebook: '#2563EB',
  googleReview: '#DF8000',
  website: '#00966F',
} as const;

export const lightColors = {
  primary: '#F65F38',
  primarySoft: '#FDEBE6',
  onPrimary: '#23100A',
  accentText: '#AB371A',
  background: '#F8F8F8',
  surface: '#FFFFFF',
  surfaceSecondary: '#F3F3F3',
  textPrimary: '#191B1F',
  textSecondary: '#66615E',
  textMuted: '#746E69',
  border: '#E5E2DF',
  controlBorder: '#938B85',
  inverse: '#23252A',
  onInverse: '#FFFFFF',
  success: '#00765A',
  successSoft: '#CFF8E7',
  danger: '#B91C1C',
  dangerSoft: '#FDE2E2',
  warning: '#845100',
  warningSoft: '#FFF0D2',
  overlay: '#000000',
  shadow: '#161412',
};
