export const colors = {
  background: '#f5f6f8',
  surface: '#ffffff',
  border: '#e2e5ea',
  text: '#15181d',
  textMuted: '#5f6673',
  accent: '#1f5dd1',
  accentSoft: '#e8efff',
  success: '#1b7f4b',
  danger: '#b3261e',
  dangerSoft: '#fdecea',
  disabled: '#b7bdc7',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
} as const;

export const typography = {
  title: { fontSize: 24, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
} as const;
