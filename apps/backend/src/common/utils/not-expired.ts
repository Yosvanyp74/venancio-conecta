/** Condición Prisma de lo que no ha caducado (empleos y anuncios). Va dentro de `AND` para no pisar otros `OR`. */
export const notExpired = () => ({ OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] });
