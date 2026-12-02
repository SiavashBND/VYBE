import type { HealthResponse } from '@vybe/shared';

export const dynamic = 'force-dynamic';

// The web app owns no DB or Redis connection; it is ready once the server is serving.
// See docs/DECISIONS.md (D-003).
export function GET(): Response {
  const body: HealthResponse = { status: 'ok' };
  return Response.json(body);
}
