import type { StaticImageData } from 'next/image';

import accesoriosElectronicos from '../../../../../packages/assets/icons/categories/Accesorios_Electronicos.webp';
import audioVideo from '../../../../../packages/assets/icons/categories/audio_y_video.webp';
import autos from '../../../../../packages/assets/icons/categories/autos.webp';
import camiones from '../../../../../packages/assets/icons/categories/camiones.webp';
import celulares from '../../../../../packages/assets/icons/categories/celulares.webp';
import clasesTutorias from '../../../../../packages/assets/icons/categories/clases_y_tutorias.webp';
import computadoras from '../../../../../packages/assets/icons/categories/computadoras.webp';
import consolasVideojuegos from '../../../../../packages/assets/icons/categories/consolas_y_videojuegos.webp';
import deportes from '../../../../../packages/assets/icons/categories/deportes.webp';
import disenoTecnologia from '../../../../../packages/assets/icons/categories/diseno_y_tecnologia.webp';
import electricidad from '../../../../../packages/assets/icons/categories/electricidad.webp';
import electronica from '../../../../../packages/assets/icons/categories/electronica.webp';
import empleos from '../../../../../packages/assets/icons/categories/empleos.webp';
import hogarMuebles from '../../../../../packages/assets/icons/categories/hogar_y_muebles.webp';
import inmuebles from '../../../../../packages/assets/icons/categories/inmuebles.webp';
import limpieza from '../../../../../packages/assets/icons/categories/limpieza.webp';
import mascotas from '../../../../../packages/assets/icons/categories/mascotas.webp';
import motos from '../../../../../packages/assets/icons/categories/motos.webp';
import otros from '../../../../../packages/assets/icons/categories/otros.webp';
import plomeria from '../../../../../packages/assets/icons/categories/plomeria.webp';
import reparaciones from '../../../../../packages/assets/icons/categories/reparaciones.webp';
import repuestos from '../../../../../packages/assets/icons/categories/repuestos.webp';
import ropaAccesorias from '../../../../../packages/assets/icons/categories/ropa_y_accesorias.webp';
import servicios from '../../../../../packages/assets/icons/categories/servicios.webp';
import vehiculo from '../../../../../packages/assets/icons/categories/vehiculo.webp';

const CATEGORY_ICON_MAP: Record<string, StaticImageData> = {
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
