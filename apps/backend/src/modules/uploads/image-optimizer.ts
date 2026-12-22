/// <reference path="../../common/types/heic-decode.d.ts" />
import sharp from 'sharp';
import heicDecode from 'heic-decode';

const MAX_SIDE = 1600;
const THUMB_SIDE = 480;
const QUALITY = 80;
// Una foto de 48 MP de un móvil actual cabe; frena imágenes que al descomprimirse agotan la memoria.
const MAX_PIXELS = 60_000_000;

const HEIC_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'];

function isHeic(buffer: Buffer): boolean {
  return (
    buffer.toString('latin1', 4, 8) === 'ftyp' && HEIC_BRANDS.includes(buffer.toString('latin1', 8, 12))
  );
}

// sharp no trae el códec de los HEIC de iPhone: se decodifican aparte (ya salen girados).
async function openHeic(buffer: Buffer) {
  const pages = await heicDecode.all({ buffer });
  try {
    const page = pages[0];
    if (!page || page.width * page.height > MAX_PIXELS) throw new Error('HEIC vacío o demasiado grande');
    const { width, height, data } = await page.decode();
    return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), {
      raw: { width, height, channels: 4 },
    });
  } finally {
    pages.dispose();
  }
}

/**
 * Convierte cualquier foto a WebP, derecha y con el lado mayor limitado, y sin metadatos
 * (los del móvil incluyen la ubicación GPS). Lanza si el contenido no es una imagen válida.
 */
export async function optimizeImage(
  buffer: Buffer,
  withThumbnail = false,
): Promise<{ image: Buffer; thumbnail?: Buffer }> {
  const source = isHeic(buffer)
    ? await openHeic(buffer)
    : sharp(buffer, { limitInputPixels: MAX_PIXELS }).rotate();

  const image = await source
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();
  if (!withThumbnail) return { image };

  const thumbnail = await sharp(image)
    .resize({ width: THUMB_SIDE, height: THUMB_SIDE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();
  return { image, thumbnail };
}

const OPTIMIZED_LISTING = /^\/uploads\/listings\/\d+-[0-9a-f]{32}\.webp$/;

/** Ruta de la miniatura de una foto de anuncio subida por nosotros; null si no tiene. */
export function thumbnailPathOf(uploadPath: string): string | null {
  return OPTIMIZED_LISTING.test(uploadPath) ? uploadPath.replace(/\.webp$/, '-thumb.webp') : null;
}
