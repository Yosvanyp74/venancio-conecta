/**
 * Convierte a WebP las fotos de anuncios subidas antes de que existiera la optimización.
 * Sin argumentos solo muestra lo que haría; con --apply lo hace. No borra los originales.
 */
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { uploadPathOf } from '../src/common/utils/upload-urls';
import { optimizeImage, thumbnailPathOf } from '../src/modules/uploads/image-optimizer';

const kb = (n: number) => `${Math.round(n / 1024)} KB`;

async function main() {
  const apply = process.argv.includes('--apply');
  const prisma = new PrismaClient();
  try {
    for (const row of await prisma.listingImage.findMany()) {
      const current = uploadPathOf(row.url);
      if (!current || thumbnailPathOf(current)) continue;
      const original = await fs.readFile(path.join(process.cwd(), current)).catch(() => null);
      if (!original) {
        console.log(`FALTA    ${current} (el archivo no existe; se deja igual)`);
        continue;
      }
      const { image, thumbnail } = await optimizeImage(original, true);
      const url = `/uploads/listings/${Date.now()}-${crypto.randomBytes(16).toString('hex')}.webp`;
      const thumb = thumbnailPathOf(url)!;
      console.log(`${apply ? 'HECHO   ' : 'SE HARÍA'} ${row.url} (${kb(original.length)}) → ${kb(image.length)} + miniatura ${kb(thumbnail!.length)}`);
      if (!apply) continue;
      await fs.writeFile(path.join(process.cwd(), url), image);
      await fs.writeFile(path.join(process.cwd(), thumb), thumbnail!);
      await prisma.listingImage.update({ where: { id: row.id }, data: { url, thumbnail: thumb } });
      console.log(`         ahora ${url}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
