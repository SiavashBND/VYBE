import { Body, Controller, HttpCode, Inject, Ip, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { Public } from '../../common/auth/decorators';
import { APP_CONFIG, AppConfig } from '../../config';
import { UsersService } from '../users/users.service';
import { RequestOtpDto, VerifyOtpDto } from './dto/auth.dto';
import { IdentityService, IssuedTokens } from './identity.service';

export const REFRESH_COOKIE = 'vybe_rt';

@Public()
@Controller('auth')
export class IdentityController {
  constructor(
    private readonly identity: IdentityService,
    private readonly users: UsersService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private cookieOptions(expires?: Date): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.COOKIE_SECURE,
      sameSite: 'lax',
      path: '/api/v1/auth',
      expires,
    };
  }

  private respond(res: Response, t: IssuedTokens) {
    res.cookie(REFRESH_COOKIE, t.refreshToken, this.cookieOptions(t.refreshExpiresAt));
    return { accessToken: t.accessToken, expiresIn: t.accessExpiresIn };
  }

  private readCookie(req: Request): string | undefined {
    const v = (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
    return typeof v === 'string' ? v : undefined;
  }

  @Post('otp/request')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  request(@Body() dto: RequestOtpDto, @Ip() ip: string) {
    return this.identity.requestOtp(dto.phone, ip);
  }

  @Post('otp/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async verify(@Body() dto: VerifyOtpDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.identity.verifyOtp(dto.phone, dto.code);
    const body = this.respond(res, result);
    return { ...body, isNew: result.isNew, user: await this.users.getMe(result.userId) };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      return this.respond(res, await this.identity.refresh(this.readCookie(req)));
    } catch (e) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw e;
    }
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.identity.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }
}
