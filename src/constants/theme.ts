/**
 * NaVi design system.
 * Change colours, type sizes, spacing and radii here and the whole app follows.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Brand, taken from the logo's own picture: clear blue on NaVi's side, warm dawn on ours, navy for
  // ink. The logo's red stays in the logo, so it never competes with the red used for warnings.
  sky: '#7FB2EA',
  /** The blue of the logo: text, icons and control outlines on white. */
  royal: '#14479C',
  skyLight: '#D3E5F9',
  skySoft: '#EAF2FC',
  apricot: '#F6B987',
  apricotLight: '#FEEAD6',
  paper: '#FBFAFC',
  paperDeep: '#EFF2F8',
  ink: '#0B1F4B',

  // Neutrals
  white: '#FFFFFF',
  surface: '#FFFFFF',
  background: '#FBFAFC',
  border: '#DCE2EE',
  text: '#0B1F4B',
  textMuted: '#4A5877',
  textFaint: '#5D6984',
  /** Outline of unselected radios, checkboxes and switches. */
  control: '#8490A9',

  // Feedback
  danger: '#B3261E',
  dangerLight: '#FBE4E1',
  success: '#23735A',
  warning: '#8A5A14',
  warningLight: '#FEEAD6',

  // Mood scale (1 = very low … 5 = very good): cool and quiet to warm and bright, never alarming.
  mood: {
    1: '#A9B7CB',
    2: '#BFD0E4',
    3: '#D3E5F9',
    4: '#FCD9B8',
    5: '#F6B987',
  } as Record<1 | 2 | 3 | 4 | 5, string>,
} as const;

export const gradients = {
  calm: [colors.skySoft, colors.paper] as const,
  hero: [colors.skyLight, colors.apricotLight] as const,
  companion: [colors.skySoft, colors.paper, '#FFF3E6'] as const,
  /** The companion's picture and the light in the logo. White reads on both ends. */
  light: ['#0B3E9E', '#2F7FE0'] as const,
  // Deep blue, used only where NaVi itself is speaking (talk panel).
  dusk: ['#0B1F4B', '#14479C', '#2C6BC4'] as const,
  // Home background follows the time of day: soft dawn, clear day, warm dusk, quiet night.
  morning: ['#FFE6CC', '#FFF4E8', colors.paper] as const,
  afternoon: ['#D3E5F9', '#EDF4FC', colors.paper] as const,
  evening: ['#FBD5B5', '#F3E9EA', colors.paper] as const,
  night: ['#BDD0EA', '#E1EAF6', colors.paper] as const,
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
 * Baloo Tammudu 2 (Ek Type, open licence), as NaVi Round: one friendly, rounded typeface drawn for both Telugu and English, so a Tenglish or
 * Telugu conversation looks as cared for as an English one. Each weight is its own family; do not set
 * `fontWeight` in screens (Android would thicken the letters twice), pick a variant instead.
 * The files in assets/fonts are made by scripts/prepare-fonts.py.
 */
export const fonts = { regular: 'NaViRound-Regular', semibold: 'NaViRound-SemiBold', bold: 'NaViRound-Bold' } as const;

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
    shadowColor: '#0B1F4B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F4B',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
} satisfies Record<string, ViewStyle>;

/** Widest a column of content gets on tablets and computers, so lines stay easy to read. */
export const MAX_CONTENT = 640;
/** Width of pages that have two columns on a laptop. */
export const MAX_WIDE = 1120;
/** Tablets show the phone layout at this width. From WIDE_FROM up, NaVi fills the browser window. */
export const PHONE_WIDTH = 460;
export const WIDE_FROM = 900;
/** The side menu on laptops. */
export const SIDEBAR_WIDTH = 236;

/** Browsers ignore hitSlop, so small buttons there get the same extra tapping room as real, unseen space. */
export const tapArea = (extra: number): ViewStyle => (Platform.OS === 'web' ? { padding: extra, margin: -extra } : {});

/** Minimum touch target recommended by Android accessibility guidelines. */
export const MIN_TOUCH = 48;
