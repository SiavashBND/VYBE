import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import * as Sentry from '@sentry/nestjs';
import type { Request, Response } from 'express';
import type { ApiError } from '@vybe/shared';
import { PinoLogger } from 'nestjs-pino';

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'UNPROCESSABLE_ENTITY',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
  501: 'NOT_IMPLEMENTED',
  503: 'SERVICE_UNAVAILABLE',
};

/** Domain errors can carry a machine-readable code: throw new BadRequestException({ code, message }). */
interface ErrorBody {
  message?: unknown;
  code?: unknown;
  details?: unknown;
}

/** Maps every thrown error to the shared ApiError shape and reports 5xx to Sentry. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { id?: string | number }>();
    const res = ctx.getResponse<Response>();

    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = STATUS_CODES[statusCode] ?? `HTTP_${statusCode}`;
    let details: unknown;

    if (exception instanceof ThrottlerException) {
      message = 'Too many requests';
    } else if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as ErrorBody;
        if (Array.isArray(b.message)) {
          message = 'Validation failed';
          code = 'VALIDATION_FAILED';
          details = b.message;
        } else if (typeof b.message === 'string') {
          message = b.message;
        }
        if (typeof b.code === 'string') code = b.code;
        if (b.details !== undefined) details = b.details;
      }
    }

    if (statusCode >= 500) {
      this.logger.error({ err: exception, requestId: req.id }, 'Unhandled exception');
      Sentry.captureException(exception, { tags: { requestId: String(req.id ?? '') } });
    }

    const payload: ApiError = {
      error: {
        statusCode,
        code,
        message,
        ...(details !== undefined && { details }),
        ...(req.id !== undefined && { requestId: String(req.id) }),
      },
    };
    res.status(statusCode).json(payload);
  }
}
