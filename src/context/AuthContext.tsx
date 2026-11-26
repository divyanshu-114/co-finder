// Who is logged in, their profile and their skills — shared with every screen.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getProfile, getUserSkills } from '@/lib/api';
import type { Profile, UserSkill } from '@/lib/types';

type AuthState = {
  session: Session | null;
  userId: string | null;
  profile: Profile | null;
  skills: UserSkill[];
  loading: boolean;
  /** Re-fetch the current user's profile and skills (after editing them). */
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) {
        setProfile(null);
        setSkills([]);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const refreshMe = useCallback(async () => {
    if (!userId) return;
    const [p, s] = await Promise.all([getProfile(userId), getUserSkills(userId)]);
    setProfile(p);
    setSkills(s);
  }, [userId]);

  // Load the profile whenever a different user logs in.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([getProfile(userId), getUserSkills(userId)])
      .then(([p, s]) => {
        if (cancelled) return;
        setProfile(p);
        setSkills(s);
      })
      .catch((e) => console.warn('Could not load profile', e));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ session, userId, profile, skills, loading, refreshMe, signOut }),
    [session, userId, profile, skills, loading, refreshMe, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/**
 * For screens that only render when logged in. Returns '' for the brief moment
 * during sign-out before those screens unmount, so callers should skip work when empty.
 */
export function useUserId(): string {
  return useAuth().userId ?? '';
}
