import { Link } from "@tanstack/react-router";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Btn, inputClass } from "@/components/ui/primitives";
import { useAuth, type AuthResult } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const MIN_PASSWORD = 8;

/** Rules a new password must meet (checked on the client before Supabase sees it). */
export const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: `At least ${MIN_PASSWORD} characters`, test: (pw) => pw.length >= MIN_PASSWORD },
  { label: "At least one letter", test: (pw) => /[A-Za-z]/.test(pw) },
  { label: "At least one number", test: (pw) => /\d/.test(pw) },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Centered card used by the sign-in, sign-up and password pages. */
export function AuthCard({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 text-gray-900 sm:px-6 dark:bg-zinc-950 dark:text-zinc-100">
      <main className="w-full max-w-sm space-y-5 sm:max-w-md">
        <header>
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-blue-700 uppercase dark:text-blue-400">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 font-mono text-[9px] font-extrabold text-white normal-case"
            >
              {"</>"}
            </span>
            {APP_NAME}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{title}</h1>
          {intro ? <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">{intro}</p> : null}
        </header>
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          {children}
        </section>
        {footer ? (
          <p className="text-center text-xs text-gray-600 dark:text-zinc-400">{footer}</p>
        ) : null}
      </main>
    </div>
  );
}

/** Notice shown on the auth pages when the site has no Supabase configuration. */
export function AccountsUnavailable() {
  return (
    <p role="status" className="text-sm text-gray-700 dark:text-zinc-300">
      Accounts are not set up on this site yet, so your progress is saved in this browser only.{" "}
      <AuthLink to="/">Continue to the dashboard</AuthLink>
    </p>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  invalid: boolean;
  describedBy?: string | undefined;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required
        className={cn(inputClass, "pr-16")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-controls={id}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-1 my-1 rounded-md px-2 text-xs font-bold text-blue-700 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400 dark:hover:bg-zinc-800"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

type Fields = { email?: boolean; password?: "current" | "new"; confirm?: boolean };
type FieldErrors = Partial<Record<"email" | "password" | "confirm", string>>;

/**
 * Email / password form: validates on submit, shows each problem next to its field, blocks
 * duplicate submissions and clears the password fields after every attempt.
 */
export function AuthForm({
  fields,
  submitLabel,
  busyLabel = "Please wait…",
  onSubmit,
  after,
  successContent,
}: {
  fields: Fields;
  submitLabel: string;
  busyLabel?: string;
  onSubmit: (values: { email: string; password: string }) => Promise<AuthResult>;
  after?: ReactNode;
  /** Replaces the form once a submission succeeds with a message (e.g. "check your inbox"). */
  successContent?: (message: string, email: string) => ReactNode;
}) {
  const uid = useId();
  const ids = {
    email: `${uid}-email`,
    password: `${uid}-password`,
    confirm: `${uid}-confirm`,
    rules: `${uid}-rules`,
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (fields.email) {
      if (!email.trim()) next.email = "Enter your email address.";
      else if (!EMAIL_RE.test(email.trim()))
        next.email = "Enter a valid email, like name@example.com.";
    }
    if (fields.password) {
      if (!password) next.password = "Enter your password.";
      else if (fields.password === "new") {
        const failed = PASSWORD_RULES.filter((r) => !r.test(password));
        if (failed.length)
          next.password = `Password needs: ${failed.map((r) => r.label.toLowerCase()).join(", ")}.`;
      }
    }
    if (fields.confirm && password && confirm !== password) {
      next.confirm = "The two passwords do not match.";
    }
    return next;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return; // no duplicate submissions
    setFormError(null);
    setNotice(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      const first = (["email", "password", "confirm"] as const).find((k) => found[k]);
      if (first) document.getElementById(ids[first])?.focus();
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await onSubmit({ email: email.trim(), password });
      if (result.ok) setNotice(result.message ?? null);
      else setFormError(result.error);
    } finally {
      inFlight.current = false;
      setBusy(false);
      setPassword("");
      setConfirm("");
    }
  };

  if (notice && successContent) return <>{successContent(notice, email.trim())}</>;

  const newPassword = fields.password === "new";
  const errorText = (key: keyof FieldErrors) =>
    errors[key] ? (
      <p
        id={`${ids[key]}-error`}
        className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400"
      >
        {errors[key]}
      </p>
    ) : null;
  const describe = (key: keyof FieldErrors, extra?: string) =>
    [errors[key] ? `${ids[key]}-error` : null, extra].filter(Boolean).join(" ") || undefined;
  const labelClass = "eyebrow text-[0.625rem] text-gray-600! dark:text-zinc-300!";

  return (
    <form onSubmit={submit} className="space-y-4" noValidate aria-busy={busy}>
      {fields.email ? (
        <div>
          <label htmlFor={ids.email} className={labelClass}>
            Email
          </label>
          <input
            id={ids.email}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            className={cn(inputClass, "mt-1")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={describe("email")}
          />
          {errorText("email")}
        </div>
      ) : null}
      {fields.password ? (
        <div>
          <label htmlFor={ids.password} className={labelClass}>
            {newPassword ? "New password" : "Password"}
          </label>
          <div className="mt-1">
            <PasswordInput
              id={ids.password}
              value={password}
              onChange={setPassword}
              autoComplete={newPassword ? "new-password" : "current-password"}
              invalid={!!errors.password}
              describedBy={describe("password", newPassword ? ids.rules : undefined)}
            />
          </div>
          {errorText("password")}
          {newPassword ? (
            <ul
              id={ids.rules}
              className="mt-2 space-y-0.5 text-xs"
              aria-label="Password requirements"
            >
              {PASSWORD_RULES.map((rule) => {
                const met = rule.test(password);
                return (
                  <li
                    key={rule.label}
                    className={
                      met
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-gray-500 dark:text-zinc-400"
                    }
                  >
                    <span aria-hidden="true">{met ? "✓" : "○"}</span> {rule.label}
                    <span className="sr-only">{met ? " (met)" : " (not met yet)"}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}
      {fields.confirm ? (
        <div>
          <label htmlFor={ids.confirm} className={labelClass}>
            Confirm password
          </label>
          <div className="mt-1">
            <PasswordInput
              id={ids.confirm}
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              invalid={!!errors.confirm}
              describedBy={describe("confirm")}
            />
          </div>
          {errorText("confirm")}
        </div>
      ) : null}
      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {formError}
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          {notice}
        </p>
      ) : null}
      <Btn type="submit" className="w-full" disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </Btn>
      {after}
    </form>
  );
}

/** Google "G" logo in its brand colours. */
function GoogleLogo() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

/** "Continue with Google" button plus an "or" divider, shown above the email form. */
export function GoogleSignIn({ next }: { next?: string | undefined }) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await signInWithGoogle(next);
    // On success the browser is already leaving for Google, so only failures come back here.
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-gray-300 bg-white px-3.5 py-2 text-sm font-bold text-gray-800 shadow-xs hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
      >
        <GoogleLogo />
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {error ? (
        <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3 text-[11px] font-bold tracking-wider text-gray-500 dark:text-zinc-400 uppercase">
        <span className="h-px flex-1 bg-gray-200 dark:bg-zinc-700" aria-hidden="true" />
        or with email
        <span className="h-px flex-1 bg-gray-200 dark:bg-zinc-700" aria-hidden="true" />
      </div>
    </div>
  );
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="font-bold text-blue-700 underline-offset-2 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blue-400"
    >
      {children}
    </Link>
  );
}
