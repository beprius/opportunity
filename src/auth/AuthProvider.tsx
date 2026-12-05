import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authRepository, type Session } from '@/data/authRepository';
import { profileRepository } from '@/data/profileRepository';
import type { Profile } from '@/domain/types';

export interface AuthState {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  /** Authenticator assurance level of the current session (aal2 = second factor verified). */
  aal: 'aal1' | 'aal2' | null;
  isSupervisor: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

function aalOf(session: Session | null): 'aal1' | 'aal2' | null {
  if (!session) return null;
  try {
    const payload = JSON.parse(atob(session.access_token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))) as { aal?: string };
    return payload.aal === 'aal2' ? 'aal2' : 'aal1';
  } catch {
    return 'aal1';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) { setProfile(null); return; }
    try {
      setProfile(await profileRepository.me(s.user.id));
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    authRepository.getSession()
      .then(async (s) => { if (!alive) return; setSession(s); await loadProfile(s); })
      .catch(() => { if (alive) setSession(null); })
      .finally(() => { if (alive) setLoading(false); });
    const off = authRepository.onChange((s) => {
      setSession((prev) => {
        if (prev?.user.id !== s?.user.id) {
          qc.clear();
          void loadProfile(s);
        }
        return s;
      });
    });
    return () => { alive = false; off(); };
  }, [loadProfile, qc]);

  const refresh = useCallback(async () => {
    const s = await authRepository.getSession();
    setSession(s);
    await loadProfile(s);
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await authRepository.signOut();
    qc.clear();
    setSession(null);
    setProfile(null);
  }, [qc]);

  const value = useMemo<AuthState>(() => ({
    loading, session, profile, aal: aalOf(session),
    isSupervisor: profile?.role === 'supervisor' && profile.isActive,
    refresh, signOut,
  }), [loading, session, profile, refresh, signOut]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
