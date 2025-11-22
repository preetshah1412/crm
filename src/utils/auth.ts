import { useEffect } from 'react';
import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';

export type UserRole = 'admin' | 'sales';

interface AuthState {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  setSession: (session: Session | null) => void;
  signIn: (params: { email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  setMockUser: (input: { id: string; email: string; name?: string; role?: UserRole }) => void;
}

const resolveRole = (user: User | null): UserRole | null => {
  const metaRole = user?.user_metadata?.role as UserRole | undefined;
  if (!user) return null;
  return metaRole ?? 'sales';
};

const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  role: null,
  loading: true,
  initialized: false,
  error: null,
  async initialize() {
    if (get().initialized) return;
    set({ loading: true });
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      set({ error: error.message, loading: false, initialized: true });
      return;
    }
    get().setSession(data.session ?? null);
    set({ initialized: true, loading: false, error: null });
  },
  setSession(session) {
    set({
      user: session?.user ?? null,
      role: resolveRole(session?.user ?? null),
      loading: false,
      error: null,
    });
  },
  async signIn({ email, password }) {
    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
    get().setSession(data.session ?? null);
    set({ initialized: true, loading: false });
  },
  async signOut() {
    set({ loading: true });
    const { error } = await supabase.auth.signOut();
    if (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
    set({ user: null, role: null, loading: false });
  },
  setMockUser({ id, email, name, role: forcedRole }) {
    const mockUser = {
      id,
      email,
      phone: '',
      app_metadata: { provider: 'email' },
      user_metadata: { name: name ?? email.split('@')[0], role: forcedRole ?? 'sales' },
      aud: 'authenticated',
      created_at: new Date().toISOString(),
      confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
      role: 'authenticated',
      updated_at: new Date().toISOString(),
      email_confirmed_at: new Date().toISOString(),
      identities: [],
      invited_at: null,
      banned_until: null,
      confirmation_sent_at: null,
      email_change_sent_at: null,
      new_email: null,
      recovery_sent_at: null,
      phone_change_sent_at: null,
      phone_confirmed_at: null,
      phone_change: null,
      email_change: null,
      instance_id: 'mock',
      factor_ids: [],
    } as unknown as User;

    set({
      user: mockUser,
      role: (forcedRole ?? 'sales') as UserRole,
      loading: false,
      initialized: true,
      error: null,
    });
  },
}));

let authSubscription: ReturnType<typeof supabase.auth.onAuthStateChange>['data']['subscription'] | null = null;

export const useAuth = () => {
  const initialized = useAuthStore((state) => state.initialized);
  const initialize = useAuthStore((state) => state.initialize);
  const setSession = useAuthStore((state) => state.setSession);
  const state = useAuthStore();

  useEffect(() => {
    if (!initialized) {
      void initialize();
    }
    if (!authSubscription) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
      });
      authSubscription = data.subscription;
    }
    return () => {
      // keep subscription for app lifetime; do not unsubscribe on component unmount
    };
  }, [initialized, initialize, setSession]);

  return state;
};

export const setMockAuthUser = (input: { id: string; email: string; name?: string; role?: UserRole }) => {
  useAuthStore.getState().setMockUser(input);
};
