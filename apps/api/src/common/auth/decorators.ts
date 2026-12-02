import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';
import type { Request } from 'express';
import type { AuthUser } from './auth.types';

export const IS_PUBLIC = 'isPublic';
/** Route works without login. If a valid token is sent, `req.user` is still populated. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const ROLES = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

export type AuthedRequest = Request & { user?: AuthUser; id?: string | number };

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user;
});

/** Anonymous visitor id sent by the web app (x-anon-id), used for guest analytics and flag rollout. */
export const AnonId = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const v = ctx.switchToHttp().getRequest<AuthedRequest>().headers['x-anon-id'];
  return typeof v === 'string' && /^[\w-]{8,64}$/.test(v) ? v : undefined;
});
