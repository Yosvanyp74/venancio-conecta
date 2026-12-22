import type { Prisma } from '@prisma/client';

/** Texto buscado en un negocio: su nombre, su descripción o cualquiera de sus productos a la venta. */
export function businessTextSearch(text: string): Prisma.BusinessWhereInput[] {
  // El teclado del móvil añade un espacio al aceptar una sugerencia.
  const contains = { contains: text.trim(), mode: 'insensitive' as const };
  return [
    { name: contains },
    { description: contains },
    {
      products: {
        some: { isActive: true, deletedAt: null, OR: [{ name: contains }, { description: contains }] },
      },
    },
  ];
}
