import { createFileRoute } from "@tanstack/react-router";

import { AccountsUnavailable, AuthForm, AuthLink, GoogleSignIn } from "@/components/AuthForm";
import { MoonLogin } from "@/components/moon/MoonLogin";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/login")({
  // Only same-site paths are accepted as a post-login destination (no open redirects).
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" &&
    search["redirect"].startsWith("/") &&
    !search["redirect"].startsWith("//")
      ? { redirect: search["redirect"] }
      : {},
  head: () => ({
    meta: [
      { title: `Sign in - ${APP_NAME}` },
      { name: "description", content: `Sign in to ${APP_NAME} to continue your 180-day plan.` },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { enabled, signIn, sessionExpired } = useAuth();
  const { redirect } = Route.useSearch();

  return (
    <MoonLogin
      title="Sign in"
      intro="Your plan, progress and notes are saved to your account and restored on any device."
      footer={
        enabled ? (
          <>
            New here? <AuthLink to="/signup">Create an account</AuthLink>
          </>
        ) : undefined
      }
    >
      {!enabled ? (
        <AccountsUnavailable />
      ) : (
        <>
          {sessionExpired ? (
            <p
              role="status"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
            >
              Your session has ended. Please sign in again - your progress is safe.
            </p>
          ) : null}
          <GoogleSignIn next={redirect} />
          <AuthForm
            fields={{ email: true, password: "current" }}
            submitLabel="Sign in"
            busyLabel="Signing in…"
            // On success AppShell moves on to the `redirect` page (or the dashboard).
            onSubmit={({ email, password }) => signIn(email, password)}
            after={
              <p className="text-center text-xs">
                <AuthLink to="/forgot-password">Forgot your password?</AuthLink>
              </p>
            }
          />
        </>
      )}
    </MoonLogin>
  );
}
