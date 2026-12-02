import { NotImplementedException } from '@nestjs/common';
import type { PaymentAdapter } from './payment.adapter';

/** MVP has no payment gateway (subscriptions are activated by admin). Zarinpal/IDPay in phase 2. */
export class StubPaymentProvider implements PaymentAdapter {
  async createPayment(): Promise<never> {
    throw new NotImplementedException('Online payment is not available yet');
  }
  async verify(): Promise<never> {
    throw new NotImplementedException('Online payment is not available yet');
  }
}
