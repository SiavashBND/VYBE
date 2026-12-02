import type { HealthResponse } from '@vybe/shared';

export const dynamic = 'force-dynamic';

export function GET(): Response {
  const body: HealthResponse = { status: 'ok' };
  return Response.json(body);
}
