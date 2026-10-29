/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase project URL (public). */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase publishable key (public; safe in the browser with RLS). Never the secret key. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
