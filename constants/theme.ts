/**
 * EvaHealth design tokens.
 *
 * Calm, warm neutrals with a deep plum anchor and soft lavender accents.
 * Phase colours are muted so the calendar reads as informative rather than
 * alarming. Keep every colour in this file — screens consume tokens only.
 */

import { Platform } from 'react-native';

export type Palette = {
  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  positive: string;
  positiveSoft: string;
  caution: string;
  cautionSoft: string;
  danger: string;
  dangerSoft: string;
  phase: {
    menstrual: string;
    menstrualSoft: string;
    follicular: string;
    follicularSoft: string;
    fertile: string;
    fertileSoft: string;
    luteal: string;
    lutealSoft: string;
  };
  chart: { primary: string; secondary: string; grid: string };
  shadow: string;
  overlay: string;
  // Legacy keys used by template components.
  tint: string;
  icon: string;
  tabIconDefault: string;
  tabIconSelected: string;
};

const light: Palette = {
  background: '#F6F4EF',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEBF4',
  surfaceRaised: '#FFFFFF',
  border: 'rgba(74, 59, 107, 0.10)',
  text: '#2B2633',
  textMuted: '#6F6880',
  textSubtle: '#9C95AA',
  primary: '#4A3B6B',
  primaryText: '#FFFFFF',
  primarySoft: '#E7E1F3',
  accent: '#A69BC6',
  accentSoft: '#F1EDFA',
  positive: '#4F8A6E',
  positiveSoft: '#E4F1EA',
  caution: '#B7793A',
  cautionSoft: '#F8EDDF',
  danger: '#B4475B',
  dangerSoft: '#F7E3E7',
  phase: {
    menstrual: '#C9677A',
    menstrualSoft: '#F6E1E5',
    follicular: '#6E9E86',
    follicularSoft: '#E3EFE8',
    fertile: '#D39A5B',
    fertileSoft: '#F8EBDB',
    luteal: '#8C7DB8',
    lutealSoft: '#ECE7F6',
  },
  chart: { primary: '#4A3B6B', secondary: '#CBBFF4', grid: 'rgba(74, 59, 107, 0.08)' },
  shadow: '#1E1632',
  overlay: 'rgba(30, 22, 50, 0.35)',
  tint: '#4A3B6B',
  icon: '#6F6880',
  tabIconDefault: '#B9B1C9',
  tabIconSelected: '#4A3B6B',
};

const dark: Palette = {
  background: '#141118',
  surface: '#1E1A24',
  surfaceMuted: '#262130',
  surfaceRaised: '#2A2534',
  border: 'rgba(203, 191, 244, 0.10)',
  text: '#F1EDF6',
  textMuted: '#B3ABC2',
  textSubtle: '#7E778C',
  primary: '#CBBFF4',
  primaryText: '#1E1632',
  primarySoft: '#332B45',
  accent: '#A69BC6',
  accentSoft: '#2B2539',
  positive: '#7FC2A0',
  positiveSoft: '#1F3129',
  caution: '#E0AE72',
  cautionSoft: '#3A2D1D',
  danger: '#E58A9C',
  dangerSoft: '#3D2128',
  phase: {
    menstrual: '#E58A9C',
    menstrualSoft: '#3D2128',
    follicular: '#8DC4A8',
    follicularSoft: '#1F3129',
    fertile: '#E3B07A',
    fertileSoft: '#3A2D1D',
    luteal: '#B3A6E0',
    lutealSoft: '#2D2740',
  },
  chart: { primary: '#CBBFF4', secondary: '#5A4E78', grid: 'rgba(203, 191, 244, 0.08)' },
  shadow: '#000000',
  overlay: 'rgba(0, 0, 0, 0.55)',
  tint: '#CBBFF4',
  icon: '#B3ABC2',
  tabIconDefault: '#6A6378',
  tabIconSelected: '#CBBFF4',
};

export const Colors = { light, dark };

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  gutter: 20,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const FontFamily = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
} as const;

export const Typography = {
  display: { fontFamily: FontFamily.semibold, fontSize: 30, lineHeight: 38, letterSpacing: -0.4 },
  title: { fontFamily: FontFamily.semibold, fontSize: 22, lineHeight: 30, letterSpacing: -0.2 },
  heading: { fontFamily: FontFamily.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: FontFamily.medium, fontSize: 15, lineHeight: 22 },
  callout: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: FontFamily.regular, fontSize: 12, lineHeight: 17 },
  label: { fontFamily: FontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  overline: { fontFamily: FontFamily.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.6 },
} as const;

export type TypographyVariant = keyof typeof Typography;

export function shadow(palette: Palette, level: 1 | 2 = 1) {
  return Platform.select({
    web: { boxShadow: `0 ${level * 4}px ${level * 12}px rgba(30,22,50,${level === 1 ? 0.05 : 0.08})` },
    default: {
      shadowColor: palette.shadow,
      shadowOpacity: level === 1 ? 0.05 : 0.09,
      shadowRadius: level * 10,
      shadowOffset: { width: 0, height: level * 4 },
      elevation: level,
    },
  }) as object;
}

/** Legacy export kept for template components. */
export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
