import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SentryModule } from '@sentry/nestjs/setup';
import { LoggerModule } from 'nestjs-pino';
import { REQUEST_ID_HEADER } from '@vybe/shared';
import { AdaptersModule } from './adapters/adapters.module';
import { AuthGuard } from './common/auth/auth.guard';
import { QueueModule } from './common/queue/queue.module';
import { RedisThrottlerStorage } from './common/throttle/redis-throttler.storage';
import { APP_CONFIG, AppConfig } from './config';
import { HealthModule } from './health/health.module';
import { ConfigModule } from './infra/config.module';
import { InfraModule } from './infra/infra.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CitiesModule } from './modules/cities/cities.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { EventsModule } from './modules/events/events.module';
import { FlagsModule } from './modules/flags/flags.module';
import { RequireFlagGuard } from './modules/flags/require-flag.guard';
import { IdentityModule } from './modules/identity/identity.module';
import { MediaModule } from './modules/media/media.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PassportModule } from './modules/passport/passport.module';
import { PlannerModule } from './modules/planner/planner.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ServicesModule } from './modules/services/services.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule,
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.LOG_LEVEL,
          // Reuse an incoming request id or create one; echo it back to the client.
          genReqId: (req, res) => {
            const incoming = req.headers[REQUEST_ID_HEADER];
            const id =
              typeof incoming === 'string' && /^[\w-]{1,64}$/.test(incoming)
                ? incoming
                : randomUUID();
            res.setHeader(REQUEST_ID_HEADER, id);
            return id;
          },
          customProps: (req) => ({ requestId: req.id }),
          // No PII in logs: drop auth/cookies and phone numbers in bodies are never logged.
          redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
          autoLogging: { ignore: (req) => req.url?.startsWith('/health') ?? false },
        },
      }),
    }),
    InfraModule,
    QueueModule,
    AdaptersModule,
    JwtModule.registerAsync({
      global: true,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ secret: config.JWT_ACCESS_SECRET }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG, RedisThrottlerStorage],
      useFactory: (config: AppConfig, storage: RedisThrottlerStorage) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: config.RATE_LIMIT_PER_MIN }],
        storage,
        skipIf: (ctx) =>
          (ctx.switchToHttp().getRequest<{ url?: string }>().url ?? '').startsWith('/health'),
      }),
    }),
    HealthModule,
    FlagsModule,
    IdentityModule,
    UsersModule,
    CategoriesModule,
    CitiesModule,
    SubscriptionsModule,
    BusinessesModule,
    ServicesModule,
    EventsModule,
    MediaModule,
    CampaignsModule,
    AnalyticsModule,
    NotificationsModule,
    PassportModule,
    DiscoveryModule,
    PlannerModule,
    ReportsModule,
    AdminModule,
  ],
  providers: [
    // Order matters: rate limit → auth → feature flag.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RequireFlagGuard },
  ],
})
export class AppModule {}
