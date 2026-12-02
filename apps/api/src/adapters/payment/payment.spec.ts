import { StubPaymentProvider } from './stub-payment.provider';
import { createPaymentAdapter } from '../adapters.module';
import { loadConfig } from '../../config';

describe('Payment adapter', () => {
  it('stub refuses payments', async () => {
    const p = createPaymentAdapter(
      loadConfig({ DATABASE_URL: 'postgresql://u:p@h:5432/d', REDIS_URL: 'redis://h:6379' }),
    );
    expect(p).toBeInstanceOf(StubPaymentProvider);
    await expect(
      p.createPayment({ amountToman: 1, description: '', callbackUrl: '', reference: '' }),
    ).rejects.toThrow(/not available/);
  });
});
