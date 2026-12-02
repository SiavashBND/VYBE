'use client';
import { useEffect } from 'react';

/**
 * Registers the PWA service worker. A new version installs in the background and only
 * activates on the next app open (we never call skipWaiting mid-session).
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  }, []);
  return null;
}
