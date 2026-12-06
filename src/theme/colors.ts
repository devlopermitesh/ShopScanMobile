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
