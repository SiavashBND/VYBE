'use client';
import { useToast } from '@vybe/ui';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';
import { useAuth } from './auth';
import { useFlag } from './flags';

export type SaveTarget = { targetType: 'BUSINESS' | 'EVENT' | 'SERVICE'; targetId: string };
const key = (t: SaveTarget) => `${t.targetType}:${t.targetId}`;
const LS = 'vybe.saved';

interface SavedState {
  isSaved(t: SaveTarget): boolean;
  toggle(t: SaveTarget): void;
  count: number;
  /** After a guest's first save we nudge them to sign up. */
  askSignup: boolean;
  dismissSignup(): void;
}
const Ctx = createContext<SavedState | null>(null);
export const useSaved = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSaved outside SavedProvider');
  return v;
};

function readLocal(): SaveTarget[] {
  try {
    return JSON.parse(localStorage.getItem(LS) ?? '[]') as SaveTarget[];
  } catch {
    return [];
  }
}

/** One-tap save that works before sign-up (local), synced to the account after login. Optimistic. */
export function SavedProvider({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  const enabled = useFlag('planner');
  const toast = useToast();
  const router = useRouter();
  const [items, setItems] = useState<Map<string, SaveTarget>>(new Map());
  const [askSignup, setAskSignup] = useState(false);
  const synced = useRef<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!me) {
      setItems(new Map(readLocal().map((t) => [key(t), t])));
      return;
    }
    if (!enabled || synced.current === me.id) return;
    synced.current = me.id;
    const local = readLocal();
    const load = local.length
      ? api<{ items: Array<SaveTarget> }>('/me/saved/sync', {
          method: 'POST',
          body: { items: local },
        }).then((r) => {
          localStorage.removeItem(LS);
          return r.items;
        })
      : api<Array<SaveTarget>>('/me/saved');
    load
      .then((rows) =>
        setItems(
          new Map(rows.map((r) => [key(r), { targetType: r.targetType, targetId: r.targetId }])),
        ),
      )
      .catch(() => undefined);
  }, [me, ready, enabled]);

  const toggle = useCallback(
    (t: SaveTarget) => {
      const k = key(t);
      const was = items.has(k);
      const next = new Map(items);
      if (was) next.delete(k);
      else next.set(k, t);
      setItems(next); // optimistic
      if (!me) {
        localStorage.setItem(LS, JSON.stringify([...next.values()]));
        if (!was && next.size === 1) setAskSignup(true);
        else if (!was) toast('ذخیره شد', { tone: 'success' });
        return;
      }
      if (!was)
        toast('ذخیره شد', {
          tone: 'success',
          action: { label: 'برنامه‌ها', onClick: () => router.push('/plan') },
        });
      api(was ? '/me/saved' : '/me/saved', { method: was ? 'DELETE' : 'POST', body: t }).catch(
        () => {
          setItems(items); // roll back
          toast('نشد! دوباره امتحان کن');
        },
      );
    },
    [items, me, toast, router],
  );

  const value = useMemo<SavedState>(
    () => ({
      isSaved: (t) => items.has(key(t)),
      toggle,
      count: items.size,
      askSignup,
      dismissSignup: () => setAskSignup(false),
    }),
    [items, toggle, askSignup],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
