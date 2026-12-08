import type { lightColors } from './colors';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = ThemeMode | 'system';
export type ThemeColors = { [Key in keyof typeof lightColors]: string };
export type AppTheme = { mode: ThemeMode; colors: ThemeColors };
