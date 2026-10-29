import type { Session, User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { getSupabase, supabaseConfigured } from "./supabase";

export type AuthResult = { ok: true; message?: string } | { ok: false; error: string };

type AuthCtx = {
  /** False when the Supabase values are missing: the app then runs on this device only. */
  enabled: boolean;
  /** True until the stored session has been restored (or found absent). */
  loading: boolean;
  session: Session | null;
  user: User | null;
  /** Set after the user follows a password-reset email link. */
  recovering: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthCtx | null>(null);

const origin = () => (typeof window === "undefined" ? "" : window.location.origin);
const fail = (error: unknown): AuthResult => ({
  ok: false,
  error: error instanceof Error ? error.message : String(error),
});
const offline = { ok: false, error: "Accounts are not configured for this site." } as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") setRecovering(false);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      enabled: supabaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      recovering,
      signIn: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error ? fail(error) : { ok: true };
      },
      signUp: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${origin()}/login` },
        });
        if (error) return fail(error);
        return data.session
          ? { ok: true }
          : { ok: true, message: "Check your inbox to confirm your email, then sign in." };
      },
      signOut: async () => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        // Local progress is kept on the device; it is tied to this account (see CloudSync).
        const { error } = await supabase.auth.signOut();
        return error ? fail(error) : { ok: true };
      },
      sendPasswordReset: async (email) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${origin()}/reset-password`,
        });
        return error
          ? fail(error)
          : { ok: true, message: "If that email has an account, a reset link is on its way." };
      },
      updatePassword: async (password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        const { error } = await supabase.auth.updateUser({ password });
        if (error) return fail(error);
        setRecovering(false);
        return { ok: true, message: "Password updated." };
      },
    }),
    [loading, session, recovering],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
