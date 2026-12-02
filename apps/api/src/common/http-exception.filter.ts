import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiError } from '@vybe/shared';
import { PinoLogger } from 'nestjs-pino';

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'UNPROCESSABLE_ENTITY',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
  503: 'SERVICE_UNAVAILABLE',
};

/** Maps every thrown error to the shared ApiError shape. */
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
    let details: unknown;

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const { message: bodyMessage } = body as { message?: unknown };
        if (Array.isArray(bodyMessage)) {
          message = 'Validation failed';
          details = bodyMessage;
        } else if (typeof bodyMessage === 'string') {
          message = bodyMessage;
        }
      }
    } else {
      // TODO(sentry): report unexpected errors once the Sentry task lands.
      this.logger.error({ err: exception }, 'Unhandled exception');
    }

    const payload: ApiError = {
      error: {
        statusCode,
        code: STATUS_CODES[statusCode] ?? `HTTP_${statusCode}`,
        message,
        ...(details !== undefined && { details }),
        ...(req.id !== undefined && { requestId: String(req.id) }),
      },
    };
    res.status(statusCode).json(payload);
  }
}
