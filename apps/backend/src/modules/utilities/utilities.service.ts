import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { addDaysToKey, zonedDateTime } from '../../common/utils/timezone';
import { CitiesService } from '../cities/cities.service';
import {
  BusRouteDto,
  CreateBusRouteDto,
  CreateDutyDto,
  CreatePharmacyDto,
  CreateUsefulPhoneDto,
  PharmacyDto,
  UsefulPhoneDto,
} from './dto';

const DAY_MS = 24 * 60 * 60 * 1000;
/** El móvil guarda la respuesta para usarla sin internet: por eso lleva también las próximas guardias. */
const DAYS_AHEAD = 14;
const MAX_DUTY_DAYS = 31;

const byTime = (times: string[]) => [...new Set(times)].sort();
const routeData = <T extends BusRouteDto>(dto: T) => ({
  ...dto,
  weekdays: byTime(dto.weekdays),
  saturdays: byTime(dto.saturdays),
  sundays: byTime(dto.sundays),
});

@Injectable()
export class UtilitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cities: CitiesService,
  ) {}

  /** Todo lo público de la ciudad en una sola respuesta. */
  async findPublic() {
    const city = (await this.cities.currentCity()) ?? (await this.cities.getDefaultCity());
    if (!city) throw new NotFoundException('Ciudad no encontrada');
    const now = new Date();
    const [duties, busRoutes, phones] = await Promise.all([
      this.prisma.pharmacyDuty.findMany({
        where: {
          pharmacy: { cityId: city.id },
          endsAt: { gt: now },
          startsAt: { lt: new Date(now.getTime() + DAYS_AHEAD * DAY_MS) },
        },
        orderBy: { startsAt: 'asc' },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          pharmacy: { select: { id: true, name: true, address: true, phone: true } },
        },
      }),
      this.prisma.busRoute.findMany({ where: { cityId: city.id }, orderBy: [{ origin: 'asc' }, { destination: 'asc' }] }),
      this.prisma.usefulPhone.findMany({ where: { cityId: city.id }, orderBy: [{ order: 'asc' }, { name: 'asc' }] }),
    ]);
    return { cityName: city.name, timezone: city.timezone, duties, busRoutes, phones };
  }

  async findAdmin(cityId: string) {
    const city = await this.getCity(cityId);
    const [pharmacies, duties, busRoutes, phones] = await Promise.all([
      this.prisma.pharmacy.findMany({ where: { cityId }, orderBy: { name: 'asc' } }),
      this.prisma.pharmacyDuty.findMany({
        where: { pharmacy: { cityId }, endsAt: { gt: new Date() } },
        orderBy: { startsAt: 'asc' },
        include: { pharmacy: { select: { id: true, name: true } } },
      }),
      this.prisma.busRoute.findMany({ where: { cityId }, orderBy: [{ origin: 'asc' }, { destination: 'asc' }] }),
      this.prisma.usefulPhone.findMany({ where: { cityId }, orderBy: [{ order: 'asc' }, { name: 'asc' }] }),
    ]);
    return { timezone: city.timezone, pharmacies, duties, busRoutes, phones };
  }

  async createPharmacy(dto: CreatePharmacyDto) {
    await this.getCity(dto.cityId);
    return this.prisma.pharmacy.create({ data: dto });
  }

  updatePharmacy(id: string, dto: PharmacyDto) {
    return this.prisma.pharmacy.update({ where: { id }, data: dto });
  }

  /** Borra también sus guardias. */
  removePharmacy(id: string) {
    return this.prisma.pharmacy.delete({ where: { id } });
  }

  /** Crea una guardia o una serie («cada 28 días, 6 veces»). Las que ya existían no se duplican. */
  async createDuties(dto: CreateDutyDto) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id: dto.pharmacyId },
      include: { city: { select: { timezone: true } } },
    });
    if (!pharmacy) throw new NotFoundException('Farmacia no encontrada');
    // Se desplaza la fecha local, no el instante: la hora se mantiene aunque cambie el huso.
    const at = (local: string, days: number) =>
      zonedDateTime(`${addDaysToKey(local.slice(0, 10), days)}${local.slice(10)}`, pharmacy.city.timezone);

    const length = at(dto.endsAt, 0).getTime() - at(dto.startsAt, 0).getTime();
    if (length <= 0) throw new BadRequestException('La guardia debe terminar después de empezar');
    if (length > MAX_DUTY_DAYS * DAY_MS) throw new BadRequestException(`Una guardia puede durar como máximo ${MAX_DUTY_DAYS} días`);

    const data = Array.from({ length: dto.times ?? 1 }, (_, i) => ({
      pharmacyId: pharmacy.id,
      startsAt: at(dto.startsAt, i * (dto.everyDays ?? 0)),
      endsAt: at(dto.endsAt, i * (dto.everyDays ?? 0)),
    }));
    const { count } = await this.prisma.pharmacyDuty.createMany({ data, skipDuplicates: true });
    return { created: count };
  }

  removeDuty(id: string) {
    return this.prisma.pharmacyDuty.delete({ where: { id } });
  }

  async createRoute(dto: CreateBusRouteDto) {
    await this.getCity(dto.cityId);
    return this.prisma.busRoute.create({ data: routeData(dto) });
  }

  updateRoute(id: string, dto: BusRouteDto) {
    return this.prisma.busRoute.update({ where: { id }, data: routeData(dto) });
  }

  removeRoute(id: string) {
    return this.prisma.busRoute.delete({ where: { id } });
  }

  async createPhone(dto: CreateUsefulPhoneDto) {
    await this.getCity(dto.cityId);
    return this.prisma.usefulPhone.create({ data: dto });
  }

  updatePhone(id: string, dto: UsefulPhoneDto) {
    return this.prisma.usefulPhone.update({ where: { id }, data: dto });
  }

  removePhone(id: string) {
    return this.prisma.usefulPhone.delete({ where: { id } });
  }

  private async getCity(id: string) {
    const city = await this.prisma.city.findUnique({ where: { id }, select: { timezone: true } });
    if (!city) throw new NotFoundException('Ciudad no encontrada');
    return city;
  }
}
