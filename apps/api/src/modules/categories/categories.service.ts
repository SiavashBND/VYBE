import { Injectable, NotFoundException } from '@nestjs/common';
import type { Category } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import type { CategoryDto, InterestDto } from './dto/categories.dto';

/** Categories and interests (catalog). Content comes from the DB / admin panel. */
@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeDisabled = false) {
    return this.prisma.category.findMany({
      where: includeDisabled ? {} : { enabled: true },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });
  }

  async bySlug(slug: string): Promise<Category> {
    const c = await this.prisma.category.findUnique({ where: { slug } });
    if (!c) throw new NotFoundException('Category not found');
    return c;
  }

  async byId(id: string): Promise<Category> {
    const c = await this.prisma.category.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Category not found');
    return c;
  }

  async assertEnabled(id: string): Promise<Category> {
    const c = await this.byId(id);
    if (!c.enabled) throw new NotFoundException('Category not available');
    return c;
  }

  create(dto: CategoryDto) {
    return this.prisma.category.create({
      data: { ...dto, slug: dto.slug ?? '', name: dto.name ?? '' },
    });
  }

  update(id: string, dto: CategoryDto) {
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  listInterests() {
    return this.prisma.interest.findMany({ orderBy: { name: 'asc' } });
  }

  createInterest(dto: InterestDto) {
    return this.prisma.interest.create({ data: dto });
  }

  updateInterest(id: string, dto: Partial<InterestDto>) {
    return this.prisma.interest.update({ where: { id }, data: dto });
  }
}
