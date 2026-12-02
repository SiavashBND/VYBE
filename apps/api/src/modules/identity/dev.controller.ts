import { Controller, Get, Inject, NotFoundException, Query } from '@nestjs/common';
import { normalizeIranPhone } from '@vybe/shared';
import { ConsoleSmsProvider } from '../../adapters/sms/console-sms.provider';
import { SMS_ADAPTER, SmsAdapter } from '../../adapters/sms/sms.adapter';
import { Public } from '../../common/auth/decorators';
import { APP_CONFIG, AppConfig } from '../../config';

/**
 * Dev-only SMS inbox (stands in for a Mailhog-like SMS console).
 * Exists only when SMS_PROVIDER=console, which config refuses in production.
 */
@Public()
@Controller('dev')
export class DevController {
  constructor(
    @Inject(SMS_ADAPTER) private readonly sms: SmsAdapter,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('sms')
  latest(@Query('phone') phone = '') {
    if (this.config.NODE_ENV === 'production' || !(this.sms instanceof ConsoleSmsProvider)) {
      throw new NotFoundException();
    }
    const p = normalizeIranPhone(phone);
    const msg = p ? this.sms.latest(p) : undefined;
    if (!msg)
      throw new NotFoundException({ code: 'NO_SMS', message: 'No code sent to this number yet' });
    return { phone: p, code: msg.code, sentAt: msg.at };
  }
}
