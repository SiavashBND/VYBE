import { Logger } from '@nestjs/common';
import type { SmsAdapter } from './sms.adapter';

/**
 * Dev/test provider: logs the code and keeps the latest code per phone in memory so the
 * dev-only inbox endpoint (/api/v1/dev/sms) can show it. Refused in production by config.
 */
export class ConsoleSmsProvider implements SmsAdapter {
  private readonly logger = new Logger('ConsoleSms');
  private readonly inbox = new Map<string, { code: string; at: Date }>();

  async sendOtp(phone: string, code: string): Promise<void> {
    this.inbox.set(phone, { code, at: new Date() });
    this.logger.log(`OTP for ${phone.slice(0, 4)}***${phone.slice(-2)}: ${code}`);
  }

  latest(phone: string): { code: string; at: Date } | undefined {
    return this.inbox.get(phone);
  }
}
