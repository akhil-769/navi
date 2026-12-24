/**
 * NaVi design system.
 * Change colours, type sizes, spacing and radii here and the whole app follows.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Brand: warm cream, sage green and a little honey, with deep leaf green for ink.
  // Token names are historical: "blue" is the honey accent.
  sage: '#8BA888',
  /** The same sage, deep enough to read as text, icons and control outlines on white. */
  sageDeep: '#47694F',
  sageLight: '#DBE6D5',
  sageSoft: '#EDF2E5',
  blue: '#E6BE74',
  blueLight: '#FAEDCF',
  cream: '#FCF7EB',
  creamDeep: '#F4ECD9',
  forest: '#22372C',

  // Neutrals
  white: '#FFFFFF',
  surface: '#FFFFFF',
  background: '#FCF7EB',
  border: '#E8E0CC',
  text: '#22372C',
  textMuted: '#526157',
  textFaint: '#626F66',
  /** Outline of unselected radios, checkboxes and switches. */
  control: '#8F9C90',

  // Feedback
  danger: '#AD4A3F',
  dangerLight: '#F8E4DE',
  success: '#3B7A57',
  warning: '#8F661F',
  warningLight: '#FAEDCF',

  // Mood scale (1 = very low … 5 = very good): cool and quiet to warm and bright, never alarming.
  mood: {
    1: '#AEBBC0',
    2: '#C4D1CD',
    3: '#DBE6D5',
    4: '#F3DFAE',
    5: '#E6BE74',
  } as Record<1 | 2 | 3 | 4 | 5, string>,
} as const;

export const gradients = {
  calm: [colors.sageSoft, colors.cream] as const,
  hero: [colors.sageLight, colors.blueLight] as const,
  companion: [colors.sageSoft, colors.cream, '#FBF0D8'] as const,
  // Deep leaves at dusk: used only where NaVi itself is speaking (welcome, talk panel).
  dusk: ['#1F3329', '#36553F', '#587A5C'] as const,
  // Home background follows the time of day: soft dawn, clear day, warm dusk, quiet night.
  morning: ['#FBE9C4', '#FBF2DC', colors.cream] as const,
  afternoon: ['#E1EBDA', '#F2F3E4', colors.cream] as const,
  evening: ['#F6E0BE', '#EFEBD6', colors.cream] as const,
  night: ['#CFDCD3', '#E6EBDD', colors.cream] as const,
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
    shadowColor: '#22372C',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#22372C',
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
