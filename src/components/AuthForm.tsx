import { Link } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";

import { Btn, Field, inputClass } from "@/components/ui/primitives";
import type { AuthResult } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const MIN_PASSWORD = 8;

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
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 text-gray-900 dark:bg-zinc-950 dark:text-zinc-100">
      <main className="w-full max-w-sm space-y-5">
        <header>
          <p className="text-[11px] font-bold tracking-wider text-blue-700 uppercase dark:text-blue-400">
            {APP_NAME}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
          {intro ? <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400">{intro}</p> : null}
        </header>
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          {children}
        </section>
        {footer ? (
          <p className="text-center text-xs text-gray-600 dark:text-zinc-400">{footer}</p>
        ) : null}
      </main>
    </div>
  );
}

type Fields = { email?: boolean; password?: "current" | "new"; confirm?: boolean };

/** Email / password form that reports the result inline and never keeps the password around. */
export function AuthForm({
  fields,
  submitLabel,
  onSubmit,
  after,
}: {
  fields: Fields;
  submitLabel: string;
  onSubmit: (values: { email: string; password: string }) => Promise<AuthResult>;
  after?: ReactNode;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (fields.password === "new" && password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for the password.`);
      return;
    }
    if (fields.confirm && password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const result = await onSubmit({ email: email.trim(), password });
    setBusy(false);
    setPassword("");
    setConfirm("");
    if (result.ok) setNotice(result.message ?? null);
    else setError(result.error);
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {fields.email ? (
        <Field label="Email">
          <input
            type="email"
            autoComplete="email"
            required
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
      ) : null}
      {fields.password ? (
        <Field label={fields.password === "new" ? "New password" : "Password"}>
          <input
            type="password"
            autoComplete={fields.password === "new" ? "new-password" : "current-password"}
            required
            minLength={fields.password === "new" ? MIN_PASSWORD : undefined}
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
      ) : null}
      {fields.confirm ? (
        <Field label="Confirm password">
          <input
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          {notice}
        </p>
      ) : null}
      <Btn type="submit" className="w-full" disabled={busy}>
        {busy ? "Please wait…" : submitLabel}
      </Btn>
      {after}
    </form>
  );
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
    >
      {children}
    </Link>
  );
}
