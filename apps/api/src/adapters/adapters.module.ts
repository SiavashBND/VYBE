import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, AppConfig } from '../config';
import { FakeMapsProvider } from './maps/fake-maps.provider';
import { MAPS_ADAPTER, MapsAdapter } from './maps/maps.adapter';
import { NeshanMapsProvider } from './maps/neshan-maps.provider';
import { PAYMENT_ADAPTER, PaymentAdapter } from './payment/payment.adapter';
import { StubPaymentProvider } from './payment/stub-payment.provider';
import { ConsolePushProvider } from './push/console-push.provider';
import { PUSH_ADAPTER, PushAdapter } from './push/push.adapter';
import { WebPushProvider } from './push/webpush.provider';
import { ConsoleSmsProvider } from './sms/console-sms.provider';
import { KavenegarSmsProvider } from './sms/kavenegar-sms.provider';
import { SMS_ADAPTER, SmsAdapter } from './sms/sms.adapter';
import { LocalStorageProvider } from './storage/local-storage.provider';
import { S3StorageProvider } from './storage/s3-storage.provider';
import { STORAGE_ADAPTER, StorageAdapter } from './storage/storage.adapter';

export function createSmsAdapter(c: AppConfig): SmsAdapter {
  return c.SMS_PROVIDER === 'kavenegar'
    ? new KavenegarSmsProvider(c.KAVENEGAR_API_KEY ?? '', c.KAVENEGAR_OTP_TEMPLATE)
    : new ConsoleSmsProvider();
}

export function createStorageAdapter(c: AppConfig): StorageAdapter {
  if (c.STORAGE_PROVIDER === 's3') {
    return new S3StorageProvider({
      endpoint: c.S3_ENDPOINT,
      region: c.S3_REGION,
      bucket: c.S3_BUCKET,
      accessKeyId: c.S3_ACCESS_KEY ?? '',
      secretAccessKey: c.S3_SECRET_KEY ?? '',
      publicBaseUrl: c.S3_PUBLIC_URL,
    });
  }
  return new LocalStorageProvider(c.STORAGE_LOCAL_DIR, c.PUBLIC_API_URL, c.STORAGE_SIGNING_SECRET);
}

export function createMapsAdapter(c: AppConfig): MapsAdapter {
  return c.MAPS_PROVIDER === 'neshan'
    ? new NeshanMapsProvider(c.NESHAN_API_KEY ?? '', c.NESHAN_STATIC_KEY)
    : new FakeMapsProvider();
}

export function createPushAdapter(c: AppConfig): PushAdapter {
  return c.PUSH_PROVIDER === 'webpush'
    ? new WebPushProvider(c.VAPID_PUBLIC_KEY ?? '', c.VAPID_PRIVATE_KEY ?? '', c.VAPID_SUBJECT)
    : new ConsolePushProvider();
}

export function createPaymentAdapter(_c: AppConfig): PaymentAdapter {
  return new StubPaymentProvider();
}

/** Vendor integrations. Business code depends on the interfaces, never on vendor SDKs. */
@Global()
@Module({
  providers: [
    { provide: SMS_ADAPTER, inject: [APP_CONFIG], useFactory: createSmsAdapter },
    { provide: STORAGE_ADAPTER, inject: [APP_CONFIG], useFactory: createStorageAdapter },
    { provide: MAPS_ADAPTER, inject: [APP_CONFIG], useFactory: createMapsAdapter },
    { provide: PUSH_ADAPTER, inject: [APP_CONFIG], useFactory: createPushAdapter },
    { provide: PAYMENT_ADAPTER, inject: [APP_CONFIG], useFactory: createPaymentAdapter },
  ],
  exports: [SMS_ADAPTER, STORAGE_ADAPTER, MAPS_ADAPTER, PUSH_ADAPTER, PAYMENT_ADAPTER],
})
export class AdaptersModule {}
