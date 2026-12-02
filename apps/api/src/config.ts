import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1')
  .default('false');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_VERSION: z.string().default('dev'),
    API_PORT: z.coerce.number().int().positive().default(4000),
    PUBLIC_API_URL: z.string().url().default('http://localhost:4000'),
    PUBLIC_WEB_URL: z.string().url().default('http://localhost:3000'),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),
    LOG_LEVEL: z
      .enum(['silent', 'fatal', 'error', 'warn', 'info', 'debug', 'trace'])
      .default('info'),
    SENTRY_DSN: z
      .string()
      .url()
      .optional()
      .or(z.literal('').transform(() => undefined)),

    // Auth
    JWT_ACCESS_SECRET: z.string().min(32).default('dev-only-access-secret-change-me-0123456789'),
    JWT_ACCESS_TTL_SEC: z.coerce.number().int().positive().default(900),
    REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
    OTP_SECRET: z.string().min(16).default('dev-only-otp-secret-change-me'),
    OTP_TTL_SEC: z.coerce.number().int().positive().default(120),
    /** Spec: 1/min and 5/hour per phone. Loosen only for automated test stacks. */
    OTP_PHONE_PER_MIN: z.coerce.number().int().positive().default(1),
    OTP_PHONE_PER_HOUR: z.coerce.number().int().positive().default(5),
    COOKIE_SECURE: bool,

    // Rate limit (global, per IP)
    RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(300),

    // Adapters
    SMS_PROVIDER: z.enum(['console', 'kavenegar']).default('console'),
    KAVENEGAR_API_KEY: z.string().optional(),
    KAVENEGAR_OTP_TEMPLATE: z.string().default('vybe-otp'),
    STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
    STORAGE_LOCAL_DIR: z.string().default('./.storage'),
    STORAGE_SIGNING_SECRET: z.string().min(16).default('dev-only-storage-secret'),
    S3_ENDPOINT: z.string().url().optional(),
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().default('vybe-media'),
    S3_ACCESS_KEY: z.string().optional(),
    S3_SECRET_KEY: z.string().optional(),
    S3_PUBLIC_URL: z.string().url().optional(),
    MAPS_PROVIDER: z.enum(['fake', 'neshan']).default('fake'),
    NESHAN_API_KEY: z.string().optional(),
    NESHAN_STATIC_KEY: z.string().optional(),
    PUSH_PROVIDER: z.enum(['console', 'webpush']).default('console'),
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().default('mailto:dev@vybe.local'),
    PAYMENT_PROVIDER: z.enum(['stub']).default('stub'),

    // Queues: run BullMQ workers in this process (set false for web-only replicas).
    QUEUE_WORKERS: bool.default('true'),
  })
  .superRefine((env, ctx) => {
    const req = (cond: boolean, key: string, msg: string) => {
      if (cond) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: msg });
    };
    if (env.NODE_ENV === 'production') {
      req(
        env.SMS_PROVIDER === 'console',
        'SMS_PROVIDER',
        'console SMS is not allowed in production',
      );
      req(env.JWT_ACCESS_SECRET.startsWith('dev-only'), 'JWT_ACCESS_SECRET', 'set a real secret');
      req(env.OTP_SECRET.startsWith('dev-only'), 'OTP_SECRET', 'set a real secret');
      req(
        env.STORAGE_SIGNING_SECRET.startsWith('dev-only'),
        'STORAGE_SIGNING_SECRET',
        'set a real secret',
      );
    }
    req(
      env.SMS_PROVIDER === 'kavenegar' && !env.KAVENEGAR_API_KEY,
      'KAVENEGAR_API_KEY',
      'required',
    );
    req(env.MAPS_PROVIDER === 'neshan' && !env.NESHAN_API_KEY, 'NESHAN_API_KEY', 'required');
    req(
      env.STORAGE_PROVIDER === 's3' && (!env.S3_ACCESS_KEY || !env.S3_SECRET_KEY),
      'S3_ACCESS_KEY',
      'S3 credentials required',
    );
    req(
      env.PUSH_PROVIDER === 'webpush' && (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY),
      'VAPID_PUBLIC_KEY',
      'VAPID keys required',
    );
  });

export type AppConfig = z.infer<typeof envSchema>;

/** Parses and validates env vars. Fails fast at boot if config is invalid. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return result.data;
}

export const APP_CONFIG = Symbol('APP_CONFIG');
