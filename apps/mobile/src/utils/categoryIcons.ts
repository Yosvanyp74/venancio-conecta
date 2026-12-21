import type { ImageSourcePropType } from 'react-native';

const accesoriosElectronicos = require('../../../../packages/assets/icons/categories/Accesorios_Electronicos.webp');
const audioVideo = require('../../../../packages/assets/icons/categories/audio_y_video.webp');
const autos = require('../../../../packages/assets/icons/categories/autos.webp');
const camiones = require('../../../../packages/assets/icons/categories/camiones.webp');
const celulares = require('../../../../packages/assets/icons/categories/celulares.webp');
const clasesTutorias = require('../../../../packages/assets/icons/categories/clases_y_tutorias.webp');
const computadoras = require('../../../../packages/assets/icons/categories/computadoras.webp');
const consolasVideojuegos = require('../../../../packages/assets/icons/categories/consolas_y_videojuegos.webp');
const deportes = require('../../../../packages/assets/icons/categories/deportes.webp');
const disenoTecnologia = require('../../../../packages/assets/icons/categories/diseno_y_tecnologia.webp');
const electricidad = require('../../../../packages/assets/icons/categories/electricidad.webp');
const electronica = require('../../../../packages/assets/icons/categories/electronica.webp');
const empleos = require('../../../../packages/assets/icons/categories/empleos.webp');
const hogarMuebles = require('../../../../packages/assets/icons/categories/hogar_y_muebles.webp');
const inmuebles = require('../../../../packages/assets/icons/categories/inmuebles.webp');
const limpieza = require('../../../../packages/assets/icons/categories/limpieza.webp');
const mascotas = require('../../../../packages/assets/icons/categories/mascotas.webp');
const motos = require('../../../../packages/assets/icons/categories/motos.webp');
const otros = require('../../../../packages/assets/icons/categories/otros.webp');
const plomeria = require('../../../../packages/assets/icons/categories/plomeria.webp');
const reparaciones = require('../../../../packages/assets/icons/categories/reparaciones.webp');
const repuestos = require('../../../../packages/assets/icons/categories/repuestos.webp');
const ropaAccesorias = require('../../../../packages/assets/icons/categories/ropa_y_accesorias.webp');
const servicios = require('../../../../packages/assets/icons/categories/servicios.webp');
const vehiculo = require('../../../../packages/assets/icons/categories/vehiculo.webp');

const CATEGORY_ICON_MAP: Record<string, ImageSourcePropType> = {
  // Top-level category slugs
  vehiculos: vehiculo,
  inmuebles: inmuebles,
  electronica: electronica,
  'hogar-muebles': hogarMuebles,
  'ropa-accesorios': ropaAccesorias,
  servicios: servicios,
  empleos: empleos,
  mascotas: mascotas,
  deportes: deportes,
  otros: otros,
  // Ionicons names stored in DB
  car: vehiculo,
  home: inmuebles,
  'phone-portrait-outline': electronica,
  'bed-outline': hogarMuebles,
  shirt: ropaAccesorias,
  'construct-outline': servicios,
  briefcase: empleos,
  'paw-outline': mascotas,
  'barbell-outline': deportes,
  'ellipsis-horizontal-outline': otros,
  // Subcategory slugs
  autos: autos,
  motos: motos,
  camiones: camiones,
  'repuestos-vehiculos': repuestos,
  repuestos: repuestos,
  celulares: celulares,
  computadoras: computadoras,
  'consolas-videojuegos': consolasVideojuegos,
  'audio-video': audioVideo,
  'accesorios-electronicos': accesoriosElectronicos,
  plomeria: plomeria,
  electricidad: electricidad,
  limpieza: limpieza,
  reparaciones: reparaciones,
  'clases-tutorias': clasesTutorias,
  'diseno-tecnologia': disenoTecnologia,
  // Alternate keys
  vehiculo: vehiculo,
  'hogar_y_muebles': hogarMuebles,
  'ropa_y_accesorias': ropaAccesorias,
  'audio_y_video': audioVideo,
  'consolas_y_videojuegos': consolasVideojuegos,
  'accesorios_electronicos': accesoriosElectronicos,
  'clases_y_tutorias': clasesTutorias,
  'diseno_y_tecnologia': disenoTecnologia,
};

const DEFAULT_CATEGORY_ICON = otros;

const normalizeKey = (value?: string | null) => value?.toLowerCase().trim() || '';

export const getCategoryIconSource = (iconName?: string | null, slug?: string | null) => {
  const iconKey = normalizeKey(iconName);
  if (iconKey && CATEGORY_ICON_MAP[iconKey]) {
    return CATEGORY_ICON_MAP[iconKey];
  }
  const slugKey = normalizeKey(slug);
  if (slugKey && CATEGORY_ICON_MAP[slugKey]) {
    return CATEGORY_ICON_MAP[slugKey];
  }
  return DEFAULT_CATEGORY_ICON;
};
