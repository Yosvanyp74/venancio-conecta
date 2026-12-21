import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Devuelve el negocio si el usuario es su dueño (o ADMIN). Lo usan productos y pedidos,
 * que el panel del comerciante gestiona por negocio.
 */
export async function getOwnedBusiness(
  prisma: PrismaService,
  businessId: string,
  user: { id: string; role: string },
) {
  const business = await prisma.business.findFirst({ where: { id: businessId, deletedAt: null } });
  if (!business) throw new NotFoundException('Negocio no encontrado');
  if (business.userId !== user.id && user.role !== 'ADMIN') {
    throw new ForbiddenException('No eres dueño de este negocio');
  }
  return business;
}
