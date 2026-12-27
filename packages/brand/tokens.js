// Identidad visual de Pertora. Fuente única de color para mobile, web-client y web-admin.
// "Erva" (verde de la yerba mate) es el primario; "Cuia" (ámbar) el acento; neutros cálidos.

const erva = {
  50: "#EEF8F2",
  100: "#E4F2EA",
  200: "#C5E4D2",
  300: "#94CCAE",
  400: "#5BAE81",
  500: "#2F9462",
  600: "#1F7A4D",
  700: "#19683F",
  800: "#14573A",
  900: "#0F4430",
  950: "#082A1D",
};

const cuia = {
  50: "#FEF6EA",
  100: "#FCEBD3",
  200: "#F8D3A3",
  300: "#F3B96F",
  400: "#EAA04C",
  500: "#E08A2E",
  600: "#C77723",
  700: "#B5651A",
  800: "#8F4E15",
  900: "#6F3C10",
  950: "#43230A",
};

// Neutros cálidos: reemplazan al gris por defecto de Tailwind (50 = crema, 900 = carbón).
const neutral = {
  50: "#FAF7F0",
  100: "#F2EEE3",
  200: "#E6E1D5",
  300: "#D3CDBE",
  400: "#94A099",
  500: "#6B7A70",
  600: "#55635A",
  700: "#3F4B44",
  800: "#2A352E",
  900: "#1F2A24",
  950: "#141C17",
};

const semantic = {
  success: "#2E9E5B",
  successLight: "#E3F5EA",
  warning: "#E0A02E",
  warningLight: "#FCF1D6",
  error: "#D64545",
  errorLight: "#FBE6E6",
  info: "#2C6E8F",
  infoLight: "#E1EFF5",
};

const brand = {
  name: "Pertora",
  defaultCity: "Venâncio Aires",
  defaultState: "RS",
  // Centro de la ciudad por defecto (se usa si el usuario no comparte su ubicación).
  defaultCoords: { latitude: -29.6064, longitude: -52.1936 },
  fontHeading: "Plus Jakarta Sans",
  fontBody: "Inter",
};

// Public portal: values measured against the approved visual reference (December 2026).
const portal = {
  green: {
    50: "#ecfdf5",
    100: "#d1fae5",
    200: "#a7f3d0",
    300: "#6ee7b7",
    400: "#34d399",
    500: "#00bc83",
    600: "#009b70",
    700: "#007c5c",
    800: "#036044",
    900: "#064e3b",
    950: "#022c22",
  },
  neutral: {
    50: "#f8fafc",
    100: "#f1f5f9",
    200: "#e2e8f0",
    300: "#cbd5e1",
    400: "#94a3b8",
    500: "#64748b",
    600: "#475569",
    700: "#334155",
    800: "#1e293b",
    900: "#182625",
    950: "#0f172a",
  },
  sections: {
    foodFrom: "lab(64.272% 57.1788 90.3583)",
    foodTo: "lab(46.4615% 57.7275 70.8507)",
    shoppingFrom: "lab(55.0481% -49.9246 15.93)",
    shoppingTo: "lab(35.3675% -33.1188 8.04002)",
    serviceFrom: "lab(49.9355% 55.1776 -81.8963)",
    serviceTo: "lab(35.2783% 67.9912 -88.793)",
    classifiedFrom: "lab(54.1736% 13.3369 -74.6839)",
    classifiedTo: "lab(36.9089% 35.0961 -85.6872)",
    homeFrom: "lab(67.3859% -49.0983 -2.63511)",
    homeTo: "lab(44.4134% -33.1436 -4.22149)",
    eventsFrom: "lab(72.7183% 31.8672 97.9407)",
    eventsTo: "lab(47.2709% 42.9082 69.2966)",
    usefulFrom: "lab(55.1767% -26.7496 -30.5139)",
    usefulTo: "lab(36.5114% -17.1989 -21.6292)",
    offersFrom: "lab(56.101% 79.4328 31.4532)",
    offersTo: "lab(41.1651% 71.6251 30.3087)",
    jobsFrom: "lab(38.4009% 52.6132 -92.3857)",
    jobsTo: "lab(26.6645% 37.9804 -68.6402)",
  },
  font: "Geist",
};
module.exports = { erva, cuia, neutral, semantic, brand, portal };
