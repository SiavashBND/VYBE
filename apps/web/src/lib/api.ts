'use client';
import type { ApiError } from '@vybe/shared';
import { anonId } from './anon';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;
const listeners = new Set<(t: string | null) => void>();

export const setAccessToken = (t: string | null) => {
  accessToken = t;
  listeners.forEach((l) => l(t));
};
export const onTokenChange = (l: (t: string | null) => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const hasToken = () => Boolean(accessToken);

/** Uses the httpOnly refresh cookie to get a new access token (single-flight). */
export function refreshSession(): Promise<string | null> {
  refreshing ??= fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'same-origin' })
    .then(async (r) => (r.ok ? ((await r.json()) as { accessToken: string }).accessToken : null))
    .catch(() => null)
    .then((t) => {
      setAccessToken(t);
      refreshing = null;
      return t;
    });
  return refreshing;
}

type Opts = Omit<RequestInit, 'body'> & { body?: unknown; raw?: boolean };

/** JSON API client for /api/v1. Retries once after refreshing an expired token. */
export async function api<T>(path: string, opts: Opts = {}, retry = true): Promise<T> {
  const headers = new Headers(opts.headers);
  headers.set('x-anon-id', anonId());
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
  const isJson = opts.body !== undefined && !(opts.body instanceof Blob);
  if (isJson) headers.set('content-type', 'application/json');
  const res = await fetch(`/api/v1${path}`, {
    ...opts,
    headers,
    credentials: 'same-origin',
    body: isJson ? JSON.stringify(opts.body) : (opts.body as BodyInit | undefined),
  });
  if (res.status === 401 && retry && accessToken) {
    if (await refreshSession()) return api<T>(path, opts, false);
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as ApiError | null;
    throw new HttpError(
      res.status,
      err?.error.code ?? `HTTP_${res.status}`,
      err?.error.message ?? res.statusText,
      err?.error.details,
    );
  }
  if (res.status === 204 || res.status === 202)
    return (await res.json().catch(() => undefined)) as T;
  return (opts.raw ? res : await res.json()) as T;
}

/** Authorized blob URL (e.g. share card, QR) for <img>/<a download>. */
export async function apiBlobUrl(path: string): Promise<string> {
  const res = await api<Response>(path, { raw: true });
  return URL.createObjectURL(await res.blob());
}
