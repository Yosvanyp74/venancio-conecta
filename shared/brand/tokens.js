// Identidad visual de Venancio Conecta. Fuente única de color para mobile, web-client y web-admin.
// "Erva" (verde de la yerba mate) es el primario; "Cuia" (ámbar) el acento; neutros cálidos.

const erva = {
  50: '#EEF8F2',
  100: '#E4F2EA',
  200: '#C5E4D2',
  300: '#94CCAE',
  400: '#5BAE81',
  500: '#2F9462',
  600: '#1F7A4D',
  700: '#19683F',
  800: '#14573A',
  900: '#0F4430',
  950: '#082A1D',
};

const cuia = {
  50: '#FEF6EA',
  100: '#FCEBD3',
  200: '#F8D3A3',
  300: '#F3B96F',
  400: '#EAA04C',
  500: '#E08A2E',
  600: '#C77723',
  700: '#B5651A',
  800: '#8F4E15',
  900: '#6F3C10',
  950: '#43230A',
};

// Neutros cálidos: reemplazan al gris por defecto de Tailwind (50 = crema, 900 = carbón).
const neutral = {
  50: '#FAF7F0',
  100: '#F2EEE3',
  200: '#E6E1D5',
  300: '#D3CDBE',
  400: '#94A099',
  500: '#6B7A70',
  600: '#55635A',
  700: '#3F4B44',
  800: '#2A352E',
  900: '#1F2A24',
  950: '#141C17',
};

const semantic = {
  success: '#2E9E5B',
  successLight: '#E3F5EA',
  warning: '#E0A02E',
  warningLight: '#FCF1D6',
  error: '#D64545',
  errorLight: '#FBE6E6',
  info: '#2C6E8F',
  infoLight: '#E1EFF5',
};

const brand = {
  name: 'Venancio Conecta',
  tagline: 'Conecta',
  defaultCity: 'Venâncio Aires',
  defaultState: 'RS',
  // Centro de la ciudad por defecto (se usa si el usuario no comparte su ubicación).
  defaultCoords: { latitude: -29.6064, longitude: -52.1936 },
  fontHeading: 'Plus Jakarta Sans',
  fontBody: 'Inter',
};

module.exports = { erva, cuia, neutral, semantic, brand };
