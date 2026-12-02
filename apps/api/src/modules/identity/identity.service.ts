import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Role } from '@prisma/client';
import { normalizeIranPhone, toEnDigits } from '@vybe/shared';
import { PinoLogger } from 'nestjs-pino';
import { SMS_ADAPTER, SmsAdapter } from '../../adapters/sms/sms.adapter';
import type { AccessTokenPayload } from '../../common/auth/auth.types';
import { APP_CONFIG, AppConfig } from '../../config';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { UsersService } from '../users/users.service';

export const MAX_OTP_ATTEMPTS = 5;
/** Per-phone limits from the spec + looser per-IP limits against enumeration. */
const limits = (c: AppConfig) =>
  [
    { scope: 'phone', window: 60, max: c.OTP_PHONE_PER_MIN },
    { scope: 'phone', window: 3600, max: c.OTP_PHONE_PER_HOUR },
    { scope: 'ip', window: 60, max: Math.max(5, c.OTP_PHONE_PER_MIN) },
    { scope: 'ip', window: 3600, max: Math.max(20, c.OTP_PHONE_PER_HOUR) },
  ] as const;

export interface IssuedTokens {
  accessToken: string;
  accessExpiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
}

function tooMany(retryAfterSec: number): HttpException {
  return new HttpException(
    { code: 'OTP_RATE_LIMITED', message: 'Too many code requests', details: { retryAfterSec } },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

@Injectable()
export class IdentityService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(SMS_ADAPTER) private readonly sms: SmsAdapter,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(IdentityService.name);
  }

  private normalize(phone: string): string {
    const p = normalizeIranPhone(phone);
    if (!p)
      throw new BadRequestException({ code: 'INVALID_PHONE', message: 'Invalid mobile number' });
    return p;
  }

  private hashCode(phone: string, code: string): string {
    return createHmac('sha256', this.config.OTP_SECRET).update(`${phone}:${code}`).digest('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async requestOtp(
    rawPhone: string,
    ip: string,
  ): Promise<{ expiresIn: number; retryAfter: number }> {
    const phone = this.normalize(rawPhone);
    for (const l of limits(this.config)) {
      const id = l.scope === 'phone' ? phone : ip;
      const n = await this.redis.hit(`otp:rl:${l.scope}:${l.window}:${id}`, l.window);
      if (n > l.max) throw tooMany(l.window);
    }
    const code = String(randomInt(10000, 100000));
    await this.prisma.otpCode.create({
      data: {
        phone,
        codeHash: this.hashCode(phone, code),
        expiresAt: new Date(Date.now() + this.config.OTP_TTL_SEC * 1000),
      },
    });
    await this.sms.sendOtp(phone, code);
    return { expiresIn: this.config.OTP_TTL_SEC, retryAfter: 60 };
  }

  async verifyOtp(rawPhone: string, rawCode: string) {
    const phone = this.normalize(rawPhone);
    const code = toEnDigits(rawCode);
    const otp = await this.prisma.otpCode.findFirst({
      where: { phone, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.expiresAt < new Date()) {
      throw new BadRequestException({
        code: 'CODE_EXPIRED',
        message: 'Code expired, request a new one',
      });
    }
    if (otp.attempts >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestException({
        code: 'TOO_MANY_ATTEMPTS',
        message: 'Too many wrong attempts, request a new code',
      });
    }
    const expected = Buffer.from(otp.codeHash);
    const given = Buffer.from(this.hashCode(phone, code));
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException({
        code: 'INVALID_CODE',
        message: 'Wrong code',
        details: { attemptsLeft: MAX_OTP_ATTEMPTS - otp.attempts - 1 },
      });
    }
    // Single use: guard against a concurrent verify of the same code.
    const used = await this.prisma.otpCode.updateMany({
      where: { id: otp.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (!used.count)
      throw new BadRequestException({ code: 'CODE_EXPIRED', message: 'Code already used' });

    const user = await this.users.upsertByPhone(phone);
    const tokens = await this.issueTokens(user.id, user.role, randomUUID());
    return { ...tokens, isNew: user.isNew, userId: user.id };
  }

  private async issueTokens(userId: string, role: Role, family: string): Promise<IssuedTokens> {
    const payload: AccessTokenPayload = { sub: userId, role };
    const accessToken = await this.jwt.signAsync(payload, {
      expiresIn: this.config.JWT_ACCESS_TTL_SEC,
    });
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshExpiresAt = new Date(Date.now() + this.config.REFRESH_TTL_DAYS * 86400_000);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(refreshToken),
        family,
        expiresAt: refreshExpiresAt,
      },
    });
    return {
      accessToken,
      accessExpiresIn: this.config.JWT_ACCESS_TTL_SEC,
      refreshToken,
      refreshExpiresAt,
    };
  }

  /**
   * Rotates a refresh token. Reusing an already-rotated token revokes the whole family
   * (likely theft), forcing a new login.
   */
  async refresh(token: string | undefined): Promise<IssuedTokens> {
    if (!token) throw new UnauthorizedException({ code: 'NO_REFRESH', message: 'Login required' });
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
    });
    if (!row)
      throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'Login required' });
    if (row.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { family: row.family, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      this.logger.warn({ userId: row.userId }, 'Refresh token reuse detected; family revoked');
      throw new UnauthorizedException({ code: 'REFRESH_REUSED', message: 'Login required' });
    }
    if (row.expiresAt < new Date())
      throw new UnauthorizedException({ code: 'REFRESH_EXPIRED', message: 'Login required' });

    const revoked = await this.prisma.refreshToken.updateMany({
      where: { id: row.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!revoked.count)
      throw new UnauthorizedException({ code: 'REFRESH_REUSED', message: 'Login required' });
    const role = await this.users.roleOf(row.userId);
    if (!role) throw new UnauthorizedException();
    return this.issueTokens(row.userId, role, row.family);
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
