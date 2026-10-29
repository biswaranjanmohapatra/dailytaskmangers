import { createFileRoute } from "@tanstack/react-router";

import { AuthCard, AuthForm, AuthLink } from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search["redirect"] === "string" && search["redirect"].startsWith("/")
      ? { redirect: search["redirect"] }
      : {},
  head: () => ({ meta: [{ title: `Sign in — ${APP_NAME}` }] }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn } = useAuth();

  return (
    <AuthCard
      title="Sign in"
      intro="Your plan, progress and notes are saved to your account and restored on any device."
      footer={
        <>
          New here? <AuthLink to="/signup">Create an account</AuthLink>
        </>
      }
    >
      <AuthForm
        fields={{ email: true, password: "current" }}
        submitLabel="Sign in"
        // On success AppShell moves on to the `redirect` page (or the dashboard).
        onSubmit={({ email, password }) => signIn(email, password)}
        after={
          <p className="text-center text-xs">
            <AuthLink to="/forgot-password">Forgot your password?</AuthLink>
          </p>
        }
      />
    </AuthCard>
  );
}
