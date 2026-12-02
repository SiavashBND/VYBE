'use client';
import type { FlagKey, ResolvedFlags } from '@vybe/shared';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { useAuth } from './auth';

const Ctx = createContext<{ flags: ResolvedFlags; loaded: boolean }>({ flags: {}, loaded: false });

/** Flags are resolved server-side for this user/city/tier and re-read on login changes. */
export function FlagsProvider({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  const [state, setState] = useState({ flags: {} as ResolvedFlags, loaded: false });
  useEffect(() => {
    if (!ready) return;
    api<ResolvedFlags>('/flags')
      .then((flags) => setState({ flags, loaded: true }))
      .catch(() => setState({ flags: {}, loaded: true }));
  }, [ready, me?.id, me?.city?.slug]);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useFlag = (key: FlagKey): boolean => useContext(Ctx).flags[key] === true;
export const useFlagsLoaded = (): boolean => useContext(Ctx).loaded;
