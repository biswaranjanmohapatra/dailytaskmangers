import type { AuthError, Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { android, isAndroidApp } from "./android";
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
  /** The session ended without the user signing out (expired or revoked). */
  sessionExpired: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  /** Checks the 6-digit code from the sign-up email; signs the user in on success. */
  verifySignupCode: (email: string, code: string) => Promise<AuthResult>;
  /** Sends a new sign-up code to an address that is still waiting for confirmation. */
  resendSignupCode: (email: string) => Promise<AuthResult>;
  /** Starts Google sign-in; the browser leaves for Google and comes back signed in. */
  signInWithGoogle: (next?: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  /** Checks the 6-digit reset code from the email; signs the user in on success. */
  verifyRecoveryCode: (email: string, code: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthCtx | null>(null);

const origin = () => (typeof window === "undefined" ? "" : window.location.origin);
const offline = { ok: false, error: "Accounts are not configured for this site." } as const;
const DUPLICATE_EMAIL =
  "An account with this email already exists. Sign in instead, or reset your password if you forgot it.";

/** Turns Supabase / network errors into messages a user can act on. */
export function friendlyAuthError(error: unknown): string {
  const e = error as Partial<AuthError> & { message?: string };
  const code = typeof e?.code === "string" ? e.code : "";
  const message = typeof e?.message === "string" ? e.message : String(error);
  const m = message.toLowerCase();
  if (code === "invalid_credentials" || m.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }
  if (code === "email_not_confirmed" || m.includes("email not confirmed")) {
    return "Your email isn't confirmed yet. Open the link in the confirmation email, then sign in.";
  }
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    m.includes("already registered")
  ) {
    return DUPLICATE_EMAIL;
  }
  if (code === "weak_password" || m.includes("password should")) {
    return `That password is too weak. ${message}`;
  }
  if (code.startsWith("over_") || m.includes("rate limit") || e?.status === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (code === "same_password") return "Choose a password different from your current one.";
  if (m.includes("failed to fetch") || m.includes("network")) {
    return "Can't reach the sign-in server. Check your internet connection and try again.";
  }
  return message || "Something went wrong. Please try again.";
}

const fail = (error: unknown): AuthResult => ({ ok: false, error: friendlyAuthError(error) });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [recovering, setRecovering] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  /** True while the user's own sign-out is in progress, so it is not reported as "expired". */
  const signingOut = useRef(false);
  const hadSession = useRef(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => {
        hadSession.current = !!data.session;
        setSession(data.session);
      })
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_IN") setSessionExpired(false);
      if (event === "SIGNED_OUT") {
        setRecovering(false);
        if (hadSession.current && !signingOut.current) setSessionExpired(true);
      }
      hadSession.current = !!next;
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
      sessionExpired,
      signIn: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          return error ? fail(error) : { ok: true };
        } catch (e) {
          return fail(e);
        }
      },
      signUp: async (email, password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${origin()}/login` },
          });
          if (error) return fail(error);
          // With email confirmation on, Supabase answers an existing address with a user that
          // has no identities (instead of an error) so addresses can't be probed silently.
          if (
            data.user &&
            Array.isArray(data.user.identities) &&
            data.user.identities.length === 0
          ) {
            return { ok: false, error: DUPLICATE_EMAIL };
          }
          return data.session
            ? { ok: true }
            : {
                ok: true,
                message: `We sent a 6-digit code to ${email}. Enter it below to activate your account.`,
              };
        } catch (e) {
          return fail(e);
        }
      },
      verifySignupCode: async (email, code) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.verifyOtp({
            email,
            token: code.trim(),
            type: "signup",
          });
          return error ? fail(error) : { ok: true };
        } catch (e) {
          return fail(e);
        }
      },
      resendSignupCode: async (email) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.resend({ type: "signup", email });
          return error ? fail(error) : { ok: true, message: `A new code was sent to ${email}.` };
        } catch (e) {
          return fail(e);
        }
      },
      signInWithGoogle: async (next) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        // Only same-site paths are allowed as the return destination.
        const path = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
        try {
          if (isAndroidApp()) {
            const { data, error } = await supabase.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: `${origin()}/android-auth.html?next=${encodeURIComponent(path)}`,
                skipBrowserRedirect: true,
              },
            });
            if (error) return fail(error);
            await android.openAuth(data.url);
            return { ok: true };
          }
          const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${origin()}${path}` },
          });
          return error ? fail(error) : { ok: true };
        } catch (e) {
          return fail(e);
        }
      },
      signOut: async () => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        // Local progress is kept on the device; it is tied to this account (see CloudSync).
        signingOut.current = true;
        try {
          const { error } = await supabase.auth.signOut();
          return error ? fail(error) : { ok: true };
        } finally {
          signingOut.current = false;
        }
      },
      sendPasswordReset: async (email) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${origin()}/reset-password`,
          });
          return error
            ? fail(error)
            : { ok: true, message: "If that email has an account, a reset link is on its way." };
        } catch (e) {
          return fail(e);
        }
      },
      verifyRecoveryCode: async (email, code) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.verifyOtp({
            email,
            token: code.trim(),
            type: "recovery",
          });
          return error ? fail(error) : { ok: true };
        } catch (e) {
          return fail(e);
        }
      },
      updatePassword: async (password) => {
        const supabase = getSupabase();
        if (!supabase) return offline;
        try {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) return fail(error);
          setRecovering(false);
          return { ok: true, message: "Password updated. Taking you to your dashboard…" };
        } catch (e) {
          return fail(e);
        }
      },
    }),
    [loading, session, recovering, sessionExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
