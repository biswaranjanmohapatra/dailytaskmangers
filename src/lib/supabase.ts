/**
 * The app's one Supabase client. It only ever holds the *publishable* key (safe in a browser
 * when Row Level Security is on); secret / service-role keys must never be added here.
 *
 * The client is created lazily in the browser: during server rendering there is no session
 * storage, so `getSupabase()` returns null there.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** True when both public Supabase values were provided at build time. */
export const supabaseConfigured = Boolean(url && key);

const g = globalThis as unknown as { __sdeSupabase?: SupabaseClient };

export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured || typeof window === "undefined") return null;
  g.__sdeSupabase ??= createClient(url!, key!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  });
  return g.__sdeSupabase;
}
