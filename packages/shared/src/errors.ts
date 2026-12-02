import { z } from 'zod';

/** Consistent error body returned by every API endpoint. */
export const apiErrorSchema = z.object({
  error: z.object({
    statusCode: z.number().int(),
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const HealthStatus = {
  Ok: 'ok',
  Error: 'error',
} as const;
export type HealthStatus = (typeof HealthStatus)[keyof typeof HealthStatus];

export interface HealthResponse {
  status: HealthStatus;
  checks?: Record<string, HealthStatus>;
}
