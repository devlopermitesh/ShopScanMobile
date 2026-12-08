import { Platform } from 'react-native';

export const typography = {
  brandName: {
    fontFamily: Platform.select({
      ios: 'AvenirNext-DemiBold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: 0.5,
    fontWeight: '600' as const,
  },
  heading: {
    fontFamily: Platform.select({
      ios: 'AvenirNext-DemiBold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600' as const,
  },
  body: {
    fontFamily: Platform.select({
      ios: 'Avenir Next',
      android: 'sans-serif',
      default: 'System',
    }),
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
} as const;

export const textVariants = {
  display: { fontSize: 30, lineHeight: 38, fontWeight: '700' },
  screenTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  metric: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '400' },
  bodySmall: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '400' },
} satisfies Record<string, import('react-native').TextStyle>;

export type TextVariant = keyof typeof textVariants;
