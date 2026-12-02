export interface SmsAdapter {
  sendOtp(phone: string, code: string): Promise<void>;
}
export const SMS_ADAPTER = Symbol('SMS_ADAPTER');
