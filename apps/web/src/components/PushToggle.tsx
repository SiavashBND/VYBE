'use client';
import { Button, useToast } from '@vybe/ui';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Opt-in web push (only when the server has VAPID keys and the SW is registered). */
export function PushToggle() {
  const toast = useToast();
  const [key, setKey] = useState<string | null>(null);
  const [state, setState] = useState<NotificationPermission | 'unsupported'>('default');
  useEffect(() => {
    if (!('Notification' in window) || !('serviceWorker' in navigator))
      return setState('unsupported');
    setState(Notification.permission);
    void api<{ publicKey: string | null }>('/push/public-key').then((r) => setKey(r.publicKey));
  }, []);
  if (!key || state !== 'default') return null;
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-card bg-surface p-4">
      <p className="text-sm">یادآوری‌ها رو رو گوشیت بگیری؟</p>
      <Button
        size="sm"
        onClick={async () => {
          const perm = await Notification.requestPermission();
          setState(perm);
          if (perm !== 'granted') return;
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: b64ToBytes(key),
          });
          await api('/me/push/subscribe', { method: 'POST', body: sub.toJSON() });
          toast('حله! خبرت می‌کنیم', { tone: 'success' });
        }}
      >
        آره
      </Button>
    </div>
  );
}
