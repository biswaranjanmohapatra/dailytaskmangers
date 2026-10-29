import { createFileRoute } from "@tanstack/react-router";

import { AccountsUnavailable, AuthCard, AuthForm, AuthLink } from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: `Create account — ${APP_NAME}` },
      { name: "description", content: `Create a free ${APP_NAME} account to save your progress.` },
    ],
  }),
  component: SignupPage,
});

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
        <AuthForm
          fields={{ email: true, password: "new", confirm: true }}
          submitLabel="Create account"
          busyLabel="Creating account…"
          // With email confirmation off, Supabase signs the user in and AppShell moves on.
          onSubmit={({ email, password }) => signUp(email, password)}
          successContent={(message) => (
            <div role="status" className="space-y-3 text-sm">
              <p className="font-bold">Check your email</p>
              <p className="text-gray-700 dark:text-zinc-300">{message}</p>
              <p className="text-xs text-gray-600 dark:text-zinc-400">
                Didn&apos;t get it? Check spam, or try signing up again in a few minutes.
              </p>
              <AuthLink to="/login">Go to sign in</AuthLink>
            </div>
          )}
        />
      )}
    </AuthCard>
  );
}
