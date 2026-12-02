import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FlagKey } from '@vybe/shared';
import type { AuthedRequest } from '../../common/auth/decorators';
import { FlagContextService } from './flag-context.service';
import { FlagsService } from './flags.service';

export const REQUIRED_FLAG = 'requiredFlag';
/** Hides the route (404 FEATURE_DISABLED) unless the flag is on for this request. */
export const RequireFlag = (key: FlagKey) => SetMetadata(REQUIRED_FLAG, key);

/** Global guard; runs after AuthGuard so the user is known. */
@Injectable()
export class RequireFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly flags: FlagsService,
    private readonly context: FlagContextService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const key = this.reflector.getAllAndOverride<FlagKey | undefined>(REQUIRED_FLAG, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!key) return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (await this.flags.isEnabled(key, await this.context.fromRequest(req))) return true;
    throw new NotFoundException({
      code: 'FEATURE_DISABLED',
      message: 'This feature is not available',
    });
  }
}
