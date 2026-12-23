/**
 * NaVi design system.
 * Change colours, type sizes, spacing and radii here and the whole app follows.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Brand: soft lavender and warm peach on a pale, airy background ("dusk bloom").
  // Token names are kept from the first palette so every screen follows automatically:
  // "sage" is now the lavender accent, "blue" the peach accent, "forest" the deep ink.
  sage: '#9B8CF2',
  sageLight: '#E7E2FD',
  sageSoft: '#F4F1FE',
  blue: '#F3A68F',
  blueLight: '#FDE9E1',
  cream: '#FCFAFF',
  creamDeep: '#F1ECFA',
  forest: '#2E2858',

  // Neutrals
  white: '#FFFFFF',
  surface: '#FFFFFF',
  background: '#FCFAFF',
  border: '#E8E2F3',
  text: '#2E2858',
  textMuted: '#615B80',
  textFaint: '#8F8AA9',

  // Feedback
  danger: '#B5524B',
  dangerLight: '#F8E4E2',
  success: '#3F8F75',
  warning: '#A97A2C',
  warningLight: '#FAF0DC',

  // Mood scale (1 = very low … 5 = very good): cool and quiet to warm and bright, never alarming.
  mood: {
    1: '#B4B0D8',
    2: '#C8C1EE',
    3: '#E3D8F3',
    4: '#F7C9B8',
    5: '#F3A68F',
  } as Record<1 | 2 | 3 | 4 | 5, string>,
} as const;

export const gradients = {
  calm: [colors.sageSoft, colors.cream] as const,
  hero: [colors.sageLight, colors.blueLight] as const,
  companion: [colors.sageSoft, colors.blueLight, colors.cream] as const,
  // Home background follows the time of day: soft dawn, clear day, warm dusk, quiet night.
  morning: ['#FFE8DD', '#FBF1F6', colors.cream] as const,
  afternoon: ['#ECE7FF', '#F8F4FF', colors.cream] as const,
  evening: ['#FBE2E6', '#ECE5FB', colors.cream] as const,
  night: ['#DCDCF5', '#ECEAF8', colors.cream] as const,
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
    shadowColor: '#2E2858',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#2E2858',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
} satisfies Record<string, ViewStyle>;

/** Minimum touch target recommended by Android accessibility guidelines. */
export const MIN_TOUCH = 48;
