'use client';
import { useAuth } from './auth';

/** Current city: the user's, else the launch city. (City list comes from the API; slug default only for guests.) */
export function useCity(): string {
  const { me } = useAuth();
  if (me?.city?.slug) return me.city.slug;
  if (typeof window !== 'undefined') {
    try {
      return localStorage.getItem('vybe.city') ?? 'tehran';
    } catch {
      /* ignore */
    }
  }
  return 'tehran';
}
