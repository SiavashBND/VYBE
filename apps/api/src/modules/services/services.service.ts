import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth/auth.types';
import { PrismaService } from '../../infra/prisma.service';
import { BusinessesService } from '../businesses/businesses.service';
import type { CreateServiceDto, ServiceDto } from './dto/service.dto';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
  ) {}

  private checkPrice(dto: ServiceDto) {
    if (dto.priceFrom !== undefined && dto.priceTo !== undefined && dto.priceTo < dto.priceFrom) {
      throw new BadRequestException({
        code: 'INVALID_PRICE',
        message: 'priceTo must be ≥ priceFrom',
      });
    }
  }

  async list(businessId: string, user: AuthUser) {
    await this.businesses.getOwned(businessId, user);
    return this.prisma.service.findMany({ where: { businessId }, orderBy: { title: 'asc' } });
  }

  async create(businessId: string, user: AuthUser, dto: CreateServiceDto) {
    await this.businesses.getOwned(businessId, user);
    this.checkPrice(dto);
    return this.prisma.service.create({ data: { ...dto, businessId } });
  }

  private async owned(businessId: string, id: string, user: AuthUser) {
    await this.businesses.getOwned(businessId, user);
    const s = await this.prisma.service.findFirst({ where: { id, businessId } });
    if (!s) throw new NotFoundException('Service not found');
    return s;
  }

  async update(businessId: string, id: string, user: AuthUser, dto: ServiceDto) {
    await this.owned(businessId, id, user);
    this.checkPrice(dto);
    return this.prisma.service.update({ where: { id }, data: dto });
  }

  async remove(businessId: string, id: string, user: AuthUser) {
    await this.owned(businessId, id, user);
    // Soft: deactivate so saved items / analytics keep their reference.
    await this.prisma.service.update({ where: { id }, data: { active: false } });
  }

  /** Public lookup (active service of an approved business). */
  async publicById(id: string) {
    const s = await this.prisma.service.findFirst({ where: { id, active: true } });
    if (!s || !(await this.businesses.exists(s.businessId))) return null;
    return s;
  }
}
