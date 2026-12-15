import { Platform } from 'react-native';

/**
 * Palette chaude : crème, encre et bronze. L'encre porte les actions
 * principales, le bronze ne sert qu'aux accents, pour qu'il reste rare.
 */
export const colors = {
  background: '#faf7f2',
  surface: '#ffffff',
  surfaceMuted: '#f3efe8',
  border: '#ebe4d9',
  borderStrong: '#d9cfbe',
  text: '#1c1a17',
  textMuted: '#7d756a',
  accent: '#a8834e',
  accentStrong: '#8c6b3c',
  accentSoft: '#f7f1e6',
  success: '#3e6b4f',
  danger: '#9b3b32',
  dangerSoft: '#fbf1ef',
  disabled: '#cfc7ba',
  shadow: '#2a231a',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

/**
 * Un serif en titrage, un sans serif en texte courant. Didot n'existe que sur
 * iOS : ailleurs, le serif système prend le relais.
 */
const display = Platform.select({ ios: 'Didot', default: 'serif' });

export const typography = {
  display: { fontFamily: display, fontSize: 34, fontWeight: '400', letterSpacing: 0.2 },
  title: { fontSize: 24, fontWeight: '700' },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 1.4 },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
  overline: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2 },
} as const;

/** Ombres basses et diffuses : elles doivent se deviner, pas se voir. */
export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    default: { elevation: 1 },
  }),
  raised: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
    },
    default: { elevation: 4 },
  }),
} as const;

/** Durées courtes : l'animation accompagne le geste, elle ne le précède pas. */
export const motion = {
  fast: 140,
  base: 260,
  slow: 420,
  stagger: 45,
  maxStaggered: 8,
} as const;
