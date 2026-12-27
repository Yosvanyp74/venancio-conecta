import { Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { PrismaService } from '../../prisma/prisma.service';

const logger = new Logger('UnusedFiles');
const UPLOAD = /^\/uploads\/[a-z]+\/[\w.-]+$/;

/** Columnas donde se guardan rutas de archivos subidos (las de tipo lista, aparte). */
const FILE_COLUMNS: [table: string, column: string][] = [
  ['users', 'avatar'], ['users', 'coverImage'], ['businesses', 'logo'], ['businesses', 'coverImage'],
  ['business_images', 'url'], ['listing_images', 'url'], ['listing_images', 'thumbnail'], ['events', 'coverImage'],
  ['coupons', 'image'], ['categories', 'image'], ['cities', 'logo'], ['cities', 'heroImage'], ['banners', 'image'], ['messages', 'mediaUrl'],
  ['job_applications', 'resumeUrl'], ['order_items', 'productImage'],
];
const FILE_LIST_COLUMNS: [table: string, column: string][] = [
  ['products', 'images'], ['events', 'images'], ['reviews', 'images'], ['reports', 'screenshots'],
];

/** Borra los archivos que ya nadie usa. Se llama cuando la base ya no los nombra; un fallo aquí no deshace nada. */
export async function removeUnusedFiles(prisma: PrismaService, files: (string | null)[]) {
  for (const file of new Set(files)) {
    if (!file || !UPLOAD.test(file)) continue;
    try {
      // La ruta la pudo escribir el usuario: si otra persona usa ese archivo, no se toca.
      if (await isInUse(prisma, file)) continue;
      await fs.rm(path.join(process.cwd(), file), { force: true });
    } catch (error) {
      logger.error(`No se pudo borrar ${file}`, (error as Error).stack);
    }
  }
}

async function isInUse(prisma: PrismaService, file: string): Promise<boolean> {
  const like = `%${file}%`;
  const checks = [
    ...FILE_COLUMNS.map(([t, c]) => Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${t}"`)} WHERE ${Prisma.raw(`"${c}"`)} LIKE ${like}`),
    ...FILE_LIST_COLUMNS.map(
      ([t, c]) => Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${t}"`)} WHERE array_to_string(${Prisma.raw(`"${c}"`)}, ' ') LIKE ${like}`,
    ),
  ];
  const rows = await prisma.$queryRaw<unknown[]>`SELECT 1 FROM (${Prisma.join(checks, ' UNION ALL ')}) AS uses LIMIT 1`;
  return rows.length > 0;
}
