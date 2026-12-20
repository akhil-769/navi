/**
 * NaVi design system.
 * Change colours, type sizes, spacing and radii here and the whole app follows.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Brand
  sage: '#8FB59A',
  sageLight: '#DCEAE0',
  sageSoft: '#EEF5F0',
  blue: '#7F9DB8',
  blueLight: '#E3ECF4',
  cream: '#FAF6EE',
  creamDeep: '#F2EBDD',
  forest: '#1F3A2E',

  // Neutrals
  white: '#FFFFFF',
  surface: '#FFFFFF',
  background: '#FAF6EE',
  border: '#E6E0D4',
  text: '#1F3A2E',
  textMuted: '#5E6F66',
  textFaint: '#8C9A92',

  // Feedback
  danger: '#B5524B',
  dangerLight: '#F6E3E1',
  success: '#4F8A62',
  warning: '#B88A3E',
  warningLight: '#F7EEDC',

  // Mood scale (1 = very low … 5 = very good). Calm, never alarming.
  mood: {
    1: '#9BA9C4',
    2: '#A9C1D3',
    3: '#C9D6C3',
    4: '#A8CBB0',
    5: '#7FB28E',
  } as Record<1 | 2 | 3 | 4 | 5, string>,
} as const;

export const gradients = {
  calm: [colors.sageSoft, colors.cream] as const,
  hero: [colors.sageLight, colors.blueLight] as const,
  companion: [colors.blueLight, colors.cream] as const,
  // Home background follows the time of day: soft dawn, clear day, warm dusk, quiet night.
  morning: ['#FBEFDF', colors.cream] as const,
  afternoon: [colors.sageSoft, colors.cream] as const,
  evening: ['#F3E6E3', '#EEEAF3', colors.cream] as const,
  night: ['#E2E7F0', '#EEF0F4', colors.cream] as const,
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

const fontFamily = Platform.select({ android: 'sans-serif', default: undefined });
const fontFamilyMedium = Platform.select({ android: 'sans-serif-medium', default: undefined });

export const typography = {
  display: { fontFamily, fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.5 },
  title: { fontFamily, fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontFamily: fontFamilyMedium, fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontFamily, fontSize: 16, lineHeight: 23, fontWeight: '400' },
  bodyStrong: { fontFamily: fontFamilyMedium, fontSize: 16, lineHeight: 23, fontWeight: '600' },
  caption: { fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label: { fontFamily: fontFamilyMedium, fontSize: 14, lineHeight: 18, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const shadows = {
  card: {
    shadowColor: '#1F3A2E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#1F3A2E',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
} satisfies Record<string, ViewStyle>;

/** Minimum touch target recommended by Android accessibility guidelines. */
export const MIN_TOUCH = 48;
