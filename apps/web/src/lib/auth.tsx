'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, onTokenChange, refreshSession, setAccessToken } from './api';

export interface Me {
  id: string;
  phone: string;
  name: string | null;
  username: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: 'USER' | 'BUSINESS_OWNER' | 'ADMIN';
  visibility: 'PUBLIC' | 'PRIVATE';
  city: { id: string; slug: string; name: string } | null;
  interests: Array<{ id: string; slug: string; name: string }>;
  onboarded: boolean;
}

interface AuthState {
  me: Me | null;
  ready: boolean;
  requestCode(phone: string): Promise<void>;
  verify(phone: string, code: string): Promise<{ isNew: boolean; me: Me }>;
  logout(): Promise<void>;
  refreshMe(): Promise<void>;
  setMe(me: Me): void;
}

const Ctx = createContext<AuthState | null>(null);
export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const refreshMe = useCallback(async () => {
    setMe(await api<Me>('/me').catch(() => null));
  }, []);

  useEffect(() => {
    // Restore the session from the refresh cookie.
    void refreshSession().then(async (t) => {
      if (t) await refreshMe();
      setReady(true);
    });
    return onTokenChange((t) => {
      if (!t) setMe(null);
    });
  }, [refreshMe]);

  const value = useMemo<AuthState>(
    () => ({
      me,
      ready,
      setMe,
      refreshMe,
      async requestCode(phone) {
        await api('/auth/otp/request', { method: 'POST', body: { phone } });
      },
      async verify(phone, code) {
        const r = await api<{ accessToken: string; isNew: boolean; user: Me }>('/auth/otp/verify', {
          method: 'POST',
          body: { phone, code },
        });
        setAccessToken(r.accessToken);
        setMe(r.user);
        return { isNew: r.isNew, me: r.user };
      },
      async logout() {
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
        setAccessToken(null);
        setMe(null);
      },
    }),
    [me, ready, refreshMe],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
