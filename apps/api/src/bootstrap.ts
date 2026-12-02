import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Logger, PinoLogger } from 'nestjs-pino';
import { API_DEFAULT_VERSION, API_PREFIX } from '@vybe/shared';
import { AllExceptionsFilter } from './common/http-exception.filter';

/** Applies global app setup. Shared by main.ts and e2e-style tests. */
export async function configureApp(app: INestApplication): Promise<void> {
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix(API_PREFIX, { exclude: ['health/live', 'health/ready'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: API_DEFAULT_VERSION });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter(await app.resolve(PinoLogger)));
  app.enableShutdownHooks();
}
