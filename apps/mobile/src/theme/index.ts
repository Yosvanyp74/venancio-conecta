import { erva, cuia, neutral, semantic } from '../../../../packages/brand/tokens';

export const colors = {
  primary: erva[600],
  primaryDark: erva[800],
  primaryLight: erva[200],
  primarySoft: erva[100],
  secondary: cuia[500],
  secondaryDark: cuia[700],
  secondarySoft: cuia[100],
  success: semantic.success,
  successLight: semantic.successLight,
  warning: semantic.warning,
  warningLight: semantic.warningLight,
  error: semantic.error,
  errorLight: semantic.errorLight,
  info: semantic.info,
  infoLight: semantic.infoLight,
  background: '#FFFFFF',
  backgroundSecondary: neutral[50],
  backgroundDark: neutral[950],
  text: neutral[900],
  textSecondary: neutral[500],
  textMuted: neutral[400],
  textDark: neutral[50],
  border: neutral[200],
  borderLight: neutral[100],
  muted: neutral[100],
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(20, 28, 23, 0.5)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  h1: { fontSize: 32, fontWeight: 'bold' as const },
  h2: { fontSize: 24, fontWeight: 'bold' as const },
  h3: { fontSize: 20, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: 'normal' as const },
  bodySmall: { fontSize: 14, fontWeight: 'normal' as const },
  caption: { fontSize: 12, fontWeight: 'normal' as const },
  tiny: { fontSize: 10, fontWeight: 'normal' as const },
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
};

const theme = { colors, spacing, typography, borderRadius, shadows };
export default theme;
