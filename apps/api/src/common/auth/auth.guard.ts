import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Role } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import type { AccessTokenPayload } from './auth.types';
import { AuthedRequest, IS_PUBLIC, ROLES } from './decorators';

/**
 * Global guard: every route requires a valid access token unless marked @Public().
 * Role checks read the role from the DB so a fresh role (e.g. new BUSINESS_OWNER) applies at once.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const targets = [ctx.getHandler(), ctx.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets) ?? false;

    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      try {
        const payload = await this.jwt.verifyAsync<AccessTokenPayload>(header.slice(7));
        req.user = { id: payload.sub, role: payload.role };
      } catch {
        if (!isPublic) throw new UnauthorizedException('Invalid or expired token');
      }
    }
    if (isPublic) return true;
    if (!req.user) throw new UnauthorizedException('Login required');

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    if (roles?.length) {
      const user = await this.prisma.user.findUnique({
        where: { id: req.user.id },
        select: { role: true, deletedAt: true },
      });
      if (!user || user.deletedAt) throw new UnauthorizedException();
      req.user.role = user.role;
      if (!roles.includes(user.role)) throw new ForbiddenException('Not allowed');
    }
    return true;
  }
}
