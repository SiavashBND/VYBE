import type { SmsAdapter } from './sms.adapter';

type FetchFn = typeof fetch;

/** Kavenegar "verify lookup" API (template-based OTP). */
export class KavenegarSmsProvider implements SmsAdapter {
  constructor(
    private readonly apiKey: string,
    private readonly template: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async sendOtp(phone: string, code: string): Promise<void> {
    const url = new URL(`https://api.kavenegar.com/v1/${this.apiKey}/verify/lookup.json`);
    url.searchParams.set('receptor', phone);
    url.searchParams.set('token', code);
    url.searchParams.set('template', this.template);
    const res = await this.fetchFn(url, { method: 'POST' });
    if (!res.ok) throw new Error(`Kavenegar error: HTTP ${res.status}`);
  }
}
