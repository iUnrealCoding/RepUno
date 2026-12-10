import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase } from '../supabase/client';

export type AccountRole = 'user' | 'trainer' | 'admin' | 'guest';

type AuthValue = {
  ready: boolean;
  session: Session | null;
  role: AccountRole;
  email: string | null;
  signUp: (email: string, password: string, username: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signInUsername: (username: string, password: string) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [accountRole, setAccountRole] = useState<Exclude<AccountRole, 'guest'>>('user');
  const role: AccountRole = session ? accountRole : 'guest';

  useEffect(() => {
    const client = supabase();
    void client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    void supabase()
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        const value = data?.role;
        setAccountRole(value === 'admin' || value === 'trainer' ? value : 'user');
      });
  }, [session]);

  const value = useMemo<AuthValue>(() => ({
    ready,
    session,
    role,
    email: session?.user.email ?? null,
    async signUp(email, password, username) {
      const { error } = await supabase().auth.signUp({ email, password, options: { data: { username: username.toLowerCase() } } });
      return error?.message ?? null;
    },
    async signIn(email, password) {
      const { error } = await supabase().auth.signInWithPassword({ email, password });
      return error?.message ?? null;
    },
    async signInUsername(username, password) {
      const { data, error } = await supabase().functions.invoke('sign-in-username', { body: { username, password } });
      if (error || !data?.access_token || !data?.refresh_token) return error?.message ?? 'Sign-in failed.';
      const { error: sessionError } = await supabase().auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
      return sessionError?.message ?? null;
    },
    async resetPassword(email) {
      const { error } = await supabase().auth.resetPasswordForEmail(email);
      return error?.message ?? null;
    },
    async signOut() {
      await supabase().auth.signOut();
    },
    async deleteAccount() {
      const { error } = await supabase().functions.invoke('account-deletion');
      if (!error) await supabase().auth.signOut();
      return error?.message ?? null;
    },
  }), [ready, role, session]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
