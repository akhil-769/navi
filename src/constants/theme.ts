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
  /** The same lavender, deep enough to read as text, icons and control outlines on white. */
  sageDeep: '#6B58CF',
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
  textFaint: '#706B8C',
  /** Outline of unselected radios, checkboxes and switches. */
  control: '#A8A2C2',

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
  companion: [colors.sageSoft, colors.cream, '#FEF3EE'] as const,
  // The sky just after sunset: used only where NaVi itself is speaking (welcome, talk panel).
  dusk: ['#2E2858', '#4A3C82', '#8B6AAE'] as const,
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

/**
 * Anek Telugu (Ek Type, open licence): one typeface drawn for both Telugu and English, so a Tenglish or
 * Telugu conversation looks as cared for as an English one. Each weight is its own family; do not set
 * `fontWeight` in screens (Android would thicken the letters twice), pick a variant instead.
 * The files in assets/fonts are made by scripts/prepare-fonts.py.
 */
export const fonts = { regular: 'AnekNaVi-Regular', semibold: 'AnekNaVi-SemiBold', bold: 'AnekNaVi-Bold' } as const;

const face = (name: string, weight: '400' | '600' | '700'): TextStyle =>
  // Browsers get a fallback and a weight for the moment before the font arrives.
  Platform.OS === 'web' ? { fontFamily: `${name}, system-ui, sans-serif`, fontWeight: weight } : { fontFamily: name };
const regular = face(fonts.regular, '400');
const semibold = face(fonts.semibold, '600');
const bold = face(fonts.bold, '700');

export const typography = {
  display: { ...bold, fontSize: 44, lineHeight: 52, letterSpacing: -0.8 },
  title: { ...bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.4 },
  heading: { ...semibold, fontSize: 20, lineHeight: 27 },
  body: { ...regular, fontSize: 17, lineHeight: 25 },
  bodyStrong: { ...semibold, fontSize: 17, lineHeight: 25 },
  caption: { ...regular, fontSize: 14, lineHeight: 20 },
  label: { ...semibold, fontSize: 15, lineHeight: 21 },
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

/** Widest a column of content gets on tablets and computers, so lines stay easy to read. */
export const MAX_CONTENT = 640;

/** Minimum touch target recommended by Android accessibility guidelines. */
export const MIN_TOUCH = 48;
