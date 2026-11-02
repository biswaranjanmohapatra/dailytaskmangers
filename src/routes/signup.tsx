import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useId, useState, type FormEvent } from "react";

import {
  AccountsUnavailable,
  AuthCard,
  AuthForm,
  AuthLink,
  GoogleSignIn,
} from "@/components/AuthForm";
import { Btn, inputClass } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: `Create account — ${APP_NAME}` },
      { name: "description", content: `Create a free ${APP_NAME} account to save your progress.` },
    ],
  }),
  component: SignupPage,
});

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

/** Second step of sign-up: the user types the 6-digit code from the email. */
function CodeStep({ email }: { email: string }) {
  const { verifySignupCode, resendSignupCode } = useAuth();
  const uid = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await verifySignupCode(email, code);
    setBusy(false);
    // On success the session starts and AppShell moves the user on; nothing else to do here.
    if (!result.ok) {
      setError(result.error);
      setCode("");
    }
  };

  const resend = async () => {
    if (busy || cooldown > 0) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await resendSignupCode(email);
    setBusy(false);
    setCooldown(RESEND_SECONDS);
    if (result.ok) setNotice(result.message ?? null);
    else setError(result.error);
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate aria-busy={busy}>
      <div>
        <p className="text-sm font-bold">Enter your code</p>
        <p className="mt-1 text-xs text-gray-600 dark:text-zinc-400">
          We sent a 6-digit code to <span className="font-bold">{email}</span>. It expires after a
          short time.
        </p>
      </div>
      <div>
        <label htmlFor={uid} className="eyebrow text-[0.625rem]">
          Verification code
        </label>
        <input
          id={uid}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          className={cn(inputClass, "mt-1 text-center font-mono text-lg tracking-[0.5em]")}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${uid}-error` : undefined}
          placeholder="000000"
        />
        {error ? (
          <p
            id={`${uid}-error`}
            className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400"
          >
            {error}
          </p>
        ) : null}
      </div>
      {notice ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          {notice}
        </p>
      ) : null}
      <Btn type="submit" className="w-full" disabled={busy || code.length !== CODE_LENGTH}>
        {busy ? "Checking…" : "Verify and continue"}
      </Btn>
      <p className="text-center text-xs text-gray-600 dark:text-zinc-400">
        Didn&apos;t get it? Check spam.{" "}
        <button
          type="button"
          onClick={resend}
          disabled={busy || cooldown > 0}
          className="font-bold text-blue-700 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
      </p>
    </form>
  );
}

function SignupPage() {
  const { enabled, signUp } = useAuth();

  return (
    <AuthCard
      title="Create your account"
      intro="Progress you already have on this device is copied into the new account the first time you sign in."
      footer={
        enabled ? (
          <>
            Already registered? <AuthLink to="/login">Sign in</AuthLink>
          </>
        ) : undefined
      }
    >
      {!enabled ? (
        <AccountsUnavailable />
      ) : (
        <>
          <GoogleSignIn />
          <AuthForm
            fields={{ email: true, password: "new", confirm: true }}
            submitLabel="Create account"
            busyLabel="Creating account…"
            // With email confirmation off, Supabase signs the user in and AppShell moves on.
            onSubmit={({ email, password }) => signUp(email, password)}
            // After sign-up the form is replaced by the code step; it needs the address only.
            successContent={(_message, email) => <CodeStep email={email} />}
          />
        </>
      )}
    </AuthCard>
  );
}
