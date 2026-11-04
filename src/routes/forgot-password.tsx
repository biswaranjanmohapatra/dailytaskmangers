import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useId, useState, type FormEvent } from "react";

import {
  AccountsUnavailable,
  AuthCard,
  AuthForm,
  AuthLink,
  MIN_PASSWORD,
  PASSWORD_RULES,
} from "@/components/AuthForm";
import { Btn, inputClass } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: `Reset password - ${APP_NAME}` }] }),
  component: ForgotPasswordPage,
});

const RESEND_SECONDS = 30;

function ForgotPasswordPage() {
  const { enabled, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState<string | null>(null);

  return (
    <AuthCard
      title="Reset your password"
      intro={
        email
          ? "Enter the 6-digit code we emailed you, then choose a new password."
          : "Enter your account email and we'll send you a 6-digit code."
      }
      footer={<AuthLink to="/login">Back to sign in</AuthLink>}
    >
      {!enabled ? (
        <AccountsUnavailable />
      ) : email === null ? (
        <AuthForm
          fields={{ email: true }}
          submitLabel="Send code"
          busyLabel="Sending…"
          onSubmit={async (values) => {
            const result = await sendPasswordReset(values.email);
            if (result.ok) setEmail(values.email);
            return result;
          }}
        />
      ) : (
        <ResetCodeStep email={email} onResent={() => {}} />
      )}
    </AuthCard>
  );
}

/** Second step: the emailed code plus the new password. */
function ResetCodeStep({ email, onResent }: { email: string; onResent: () => void }) {
  const { verifyRecoveryCode, sendPasswordReset, updatePassword } = useAuth();
  const uid = useId();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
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
    setError(null);
    setNotice(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    const failed = PASSWORD_RULES.filter((r) => !r.test(password));
    if (failed.length) {
      setError(`Password needs: ${failed.map((r) => r.label.toLowerCase()).join(", ")}.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const verified = await verifyRecoveryCode(email, code);
    if (!verified.ok) {
      setBusy(false);
      setError(verified.error);
      setCode("");
      return;
    }
    const updated = await updatePassword(password);
    setBusy(false);
    if (!updated.ok) setError(updated.error);
    // On success the session is active and AppShell moves the user on.
  };

  const resend = async () => {
    if (busy || cooldown > 0) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await sendPasswordReset(email);
    setBusy(false);
    setCooldown(RESEND_SECONDS);
    if (result.ok) {
      setNotice(`A new code was sent to ${email}.`);
      onResent();
    } else setError(result.error);
  };

  const label = "eyebrow text-[0.625rem]";
  return (
    <form onSubmit={submit} className="space-y-4" noValidate aria-busy={busy}>
      <div>
        <label htmlFor={`${uid}-code`} className={label}>
          Verification code
        </label>
        <input
          id={`${uid}-code`}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className={`${inputClass} mt-1 text-center font-mono text-lg tracking-[0.5em]`}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
        />
      </div>
      <div>
        <label htmlFor={`${uid}-pw`} className={label}>
          New password
        </label>
        <input
          id={`${uid}-pw`}
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          className={`${inputClass} mt-1`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor={`${uid}-confirm`} className={label}>
          Confirm new password
        </label>
        <input
          id={`${uid}-confirm`}
          type="password"
          autoComplete="new-password"
          className={`${inputClass} mt-1`}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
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
        {busy ? "Updating…" : "Set new password"}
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
