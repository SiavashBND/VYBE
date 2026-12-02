import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role, Visibility } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import type { AdminUpdateUserDto, ListUsersQuery, UpdateMeDto } from './dto/users.dto';

const ME_SELECT = {
  id: true,
  phone: true,
  name: true,
  username: true,
  avatarUrl: true,
  bio: true,
  role: true,
  visibility: true,
  createdAt: true,
  city: { select: { id: true, slug: true, name: true } },
  interests: { select: { interest: { select: { id: true, slug: true, name: true } } } },
} satisfies Prisma.UserSelect;

export type Me = Omit<Prisma.UserGetPayload<{ select: typeof ME_SELECT }>, 'interests'> & {
  interests: Array<{ id: string; slug: string; name: string }>;
  onboarded: boolean;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertByPhone(phone: string): Promise<{ id: string; role: Role; isNew: boolean }> {
    const existing = await this.prisma.user.findUnique({
      where: { phone },
      select: { id: true, role: true, deletedAt: true },
    });
    if (existing && !existing.deletedAt)
      return { id: existing.id, role: existing.role, isNew: false };
    if (existing?.deletedAt)
      throw new BadRequestException({ code: 'ACCOUNT_DELETED', message: 'Account is disabled' });
    const user = await this.prisma.user.create({
      data: { phone },
      select: { id: true, role: true },
    });
    return { ...user, isNew: true };
  }

  async getMe(id: string): Promise<Me> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: ME_SELECT,
    });
    if (!user) throw new NotFoundException();
    return {
      ...user,
      interests: user.interests.map((i) => i.interest),
      onboarded: Boolean(user.city),
    };
  }

  async citySlugOf(id: string): Promise<string | undefined> {
    const u = await this.prisma.user.findUnique({
      where: { id },
      select: { city: { select: { slug: true } } },
    });
    return u?.city?.slug;
  }

  async roleOf(id: string): Promise<Role | undefined> {
    return (await this.prisma.user.findUnique({ where: { id }, select: { role: true } }))?.role;
  }

  async updateMe(id: string, dto: UpdateMeDto): Promise<Me> {
    if (dto.cityId) {
      const city = await this.prisma.city.findFirst({ where: { id: dto.cityId, enabled: true } });
      if (!city)
        throw new BadRequestException({
          code: 'CITY_UNAVAILABLE',
          message: 'City is not available',
        });
    }
    try {
      await this.prisma.user.update({
        where: { id },
        data: {
          name: dto.name,
          username: dto.username?.toLowerCase(),
          bio: dto.bio,
          cityId: dto.cityId,
          visibility: dto.visibility,
          avatarUrl: dto.avatarUrl,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException({ code: 'USERNAME_TAKEN', message: 'Username is taken' });
      }
      throw e;
    }
    return this.getMe(id);
  }

  async setInterests(id: string, interestIds: string[]): Promise<Me> {
    const valid = await this.prisma.interest.findMany({
      where: { id: { in: interestIds } },
      select: { id: true },
    });
    await this.prisma.$transaction([
      this.prisma.userInterest.deleteMany({ where: { userId: id } }),
      this.prisma.userInterest.createMany({
        data: valid.map((i) => ({ userId: id, interestId: i.id })),
      }),
    ]);
    return this.getMe(id);
  }

  async publicByUsername(username: string) {
    const user = await this.prisma.user.findFirst({
      where: { username: username.toLowerCase(), deletedAt: null, visibility: Visibility.PUBLIC },
      select: {
        id: true,
        name: true,
        username: true,
        avatarUrl: true,
        bio: true,
        city: { select: { name: true } },
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  async promoteToBusinessOwner(id: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id, role: Role.USER },
      data: { role: Role.BUSINESS_OWNER },
    });
  }

  // --- admin ---
  async adminList(q: ListUsersQuery) {
    const where: Prisma.UserWhereInput = q.q
      ? {
          OR: [
            { phone: { contains: q.q } },
            { name: { contains: q.q, mode: 'insensitive' } },
            { username: { contains: q.q.toLowerCase() } },
          ],
        }
      : {};
    if (q.role) where.role = q.role;
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: q.limit ?? 50,
        skip: q.offset ?? 0,
        select: {
          id: true,
          phone: true,
          name: true,
          username: true,
          role: true,
          createdAt: true,
          deletedAt: true,
          city: { select: { name: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  async adminUpdate(id: string, dto: AdminUpdateUserDto) {
    return this.prisma.user.update({
      where: { id },
      data: {
        role: dto.role,
        deletedAt: dto.disabled === undefined ? undefined : dto.disabled ? new Date() : null,
      },
      select: { id: true, role: true, deletedAt: true },
    });
  }

  count() {
    return this.prisma.user.count({ where: { deletedAt: null } });
  }
}
