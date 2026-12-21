import type { Ionicons } from '@expo/vector-icons';

type GlyphName = keyof typeof Ionicons.glyphMap;

// Iconos de línea de un solo color (misma lógica que web-client/.../categoryLineIcons.ts).
const GLYPHS: Record<string, GlyphName> = {
  vehiculos: 'car-outline',
  vehiculo: 'car-outline',
  car: 'car-outline',
  autos: 'car-outline',
  motos: 'bicycle-outline',
  camiones: 'bus-outline',
  repuestos: 'build-outline',
  'repuestos-vehiculos': 'build-outline',
  inmuebles: 'home-outline',
  home: 'home-outline',
  electronica: 'phone-portrait-outline',
  'phone-portrait-outline': 'phone-portrait-outline',
  celulares: 'phone-portrait-outline',
  computadoras: 'laptop-outline',
  'consolas-videojuegos': 'game-controller-outline',
  'audio-video': 'headset-outline',
  'accesorios-electronicos': 'hardware-chip-outline',
  'hogar-muebles': 'bed-outline',
  'bed-outline': 'bed-outline',
  'ropa-accesorios': 'shirt-outline',
  shirt: 'shirt-outline',
  servicios: 'construct-outline',
  'construct-outline': 'construct-outline',
  plomeria: 'water-outline',
  electricidad: 'flash-outline',
  limpieza: 'sparkles-outline',
  reparaciones: 'hammer-outline',
  'clases-tutorias': 'school-outline',
  'diseno-tecnologia': 'color-palette-outline',
  empleos: 'briefcase-outline',
  briefcase: 'briefcase-outline',
  mascotas: 'paw-outline',
  'paw-outline': 'paw-outline',
  deportes: 'barbell-outline',
  'barbell-outline': 'barbell-outline',
  otros: 'ellipsis-horizontal-outline',
  'ellipsis-horizontal-outline': 'ellipsis-horizontal-outline',
};

const normalize = (value?: string | null) => value?.toLowerCase().trim().replace(/_/g, '-') || '';

export function getCategoryGlyph(iconName?: string | null, slug?: string | null): GlyphName {
  return GLYPHS[normalize(iconName)] ?? GLYPHS[normalize(slug)] ?? 'ellipsis-horizontal-outline';
}
