export interface CreatePaymentInput {
  amountToman: number;
  description: string;
  callbackUrl: string;
  reference: string;
}
export interface PaymentAdapter {
  createPayment(input: CreatePaymentInput): Promise<{ redirectUrl: string; authority: string }>;
  verify(authority: string, amountToman: number): Promise<{ ok: boolean; refId?: string }>;
}
export const PAYMENT_ADAPTER = Symbol('PAYMENT_ADAPTER');
