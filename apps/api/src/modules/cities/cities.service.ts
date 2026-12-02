import { Injectable, NotFoundException } from '@nestjs/common';
import type { City } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import type { AreaDto, CityDto } from './dto/cities.dto';

@Injectable()
export class CitiesService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeDisabled = false) {
    return this.prisma.city.findMany({
      where: includeDisabled ? {} : { enabled: true },
      orderBy: { name: 'asc' },
    });
  }

  async bySlug(slug: string, enabledOnly = true): Promise<City> {
    const c = await this.prisma.city.findUnique({ where: { slug } });
    if (!c || (enabledOnly && !c.enabled)) throw new NotFoundException('City not found');
    return c;
  }

  async byId(id: string): Promise<City> {
    const c = await this.prisma.city.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('City not found');
    return c;
  }

  async areas(citySlug: string) {
    const city = await this.bySlug(citySlug);
    return this.prisma.area.findMany({ where: { cityId: city.id }, orderBy: { name: 'asc' } });
  }

  async assertArea(cityId: string, areaId: string): Promise<void> {
    const a = await this.prisma.area.findFirst({ where: { id: areaId, cityId } });
    if (!a) throw new NotFoundException('Area not found in city');
  }

  createCity(dto: CityDto) {
    return this.prisma.city.create({
      data: {
        slug: dto.slug ?? '',
        name: dto.name ?? '',
        lat: dto.lat ?? 0,
        lng: dto.lng ?? 0,
        enabled: dto.enabled,
      },
    });
  }
  updateCity(id: string, dto: CityDto) {
    return this.prisma.city.update({ where: { id }, data: dto });
  }
  async allAreas(cityId: string) {
    return this.prisma.area.findMany({ where: { cityId }, orderBy: { name: 'asc' } });
  }
  createArea(cityId: string, dto: AreaDto) {
    return this.prisma.area.create({ data: { cityId, ...dto } });
  }
  updateArea(id: string, dto: Partial<AreaDto>) {
    return this.prisma.area.update({ where: { id }, data: dto });
  }
}
