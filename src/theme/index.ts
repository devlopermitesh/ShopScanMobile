export { colors } from './colors';
export { typography } from './typography';
export { spacing } from './spacing';
export { radius } from './radius';
export { shadows } from './shadows';

export const brand = {
  name: 'StoreScan',
  tagline: 'Your business. At a glance.',
} as const;

export { channelColors } from './colors';
export { textVariants } from './typography';
export type { TextVariant } from './typography';
export { touchTarget } from './spacing';
export { lightTheme } from './light.theme';
export { darkTheme } from './dark.theme';
export type {
  AppTheme,
  ThemeColors,
  ThemeMode,
  ThemePreference,
} from './theme.types';
