import { resolve } from 'node:path';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import express from 'express';
import { Logger, PinoLogger } from 'nestjs-pino';
import { API_DEFAULT_VERSION, API_PREFIX } from '@vybe/shared';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { APP_CONFIG, AppConfig } from './config';

/** Applies global app setup. Shared by main.ts and integration tests. */
export async function configureApp(app: INestApplication): Promise<void> {
  const config = app.get<AppConfig>(APP_CONFIG);
  app.useLogger(app.get(Logger));
  const http = app.getHttpAdapter().getInstance() as express.Express;
  http.set('trust proxy', 1);
  http.disable('x-powered-by');
  http.use((_req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    res.setHeader('x-frame-options', 'DENY');
    next();
  });
  app.use(cookieParser());
  // Raw body for signed local uploads (dev storage).
  app.use('/api/v1/media/local', express.raw({ type: () => true, limit: '10mb' }));
  if (config.STORAGE_PROVIDER === 'local') {
    app.use(
      '/media',
      express.static(resolve(config.STORAGE_LOCAL_DIR), {
        maxAge: '7d',
        immutable: true,
        fallthrough: false,
      }),
    );
  }
  app.enableCors({ origin: [config.PUBLIC_WEB_URL], credentials: true });
  app.setGlobalPrefix(API_PREFIX, { exclude: ['health/live', 'health/ready'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: API_DEFAULT_VERSION });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter(await app.resolve(PinoLogger)));
  app.enableShutdownHooks();
}
