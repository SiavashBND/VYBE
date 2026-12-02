import { ArgumentsHost, BadRequestException, NotFoundException } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import type { PinoLogger } from 'nestjs-pino';
import { AllExceptionsFilter } from './http-exception.filter';

jest.mock('@sentry/nestjs', () => ({ captureException: jest.fn() }));

function run(err: unknown) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ id: 'r1' }), getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  const logger = { error: jest.fn() } as unknown as PinoLogger;
  new AllExceptionsFilter(logger).catch(err, host);
  return { status: status.mock.calls[0][0] as number, body: json.mock.calls[0][0] };
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reports unexpected errors to Sentry as 500', () => {
    const r = run(new Error('boom'));
    expect(r.status).toBe(500);
    expect(r.body.error).toMatchObject({ code: 'INTERNAL_ERROR', requestId: 'r1' });
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it('does not report 4xx and keeps domain codes', () => {
    const r = run(new BadRequestException({ code: 'INVALID_CODE', message: 'Wrong code' }));
    expect(r.body.error).toMatchObject({
      statusCode: 400,
      code: 'INVALID_CODE',
      message: 'Wrong code',
    });
    expect(run(new NotFoundException()).status).toBe(404);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('maps validation errors', () => {
    const r = run(new BadRequestException(['phone must be a string']));
    expect(r.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: ['phone must be a string'],
    });
  });
});
