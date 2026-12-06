import {Platform} from 'react-native';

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
