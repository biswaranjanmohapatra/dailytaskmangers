import { createFileRoute } from "@tanstack/react-router";

import { AccountsUnavailable, AuthCard, AuthForm, AuthLink } from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: `Reset password — ${APP_NAME}` }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { enabled, sendPasswordReset } = useAuth();
  return (
    <AuthCard
      title="Reset your password"
      intro="Enter your account email and we'll send you a link to choose a new password."
      footer={<AuthLink to="/login">Back to sign in</AuthLink>}
    >
      {enabled ? (
        <AuthForm
          fields={{ email: true }}
          submitLabel="Send reset link"
          busyLabel="Sending…"
          onSubmit={({ email }) => sendPasswordReset(email)}
        />
      ) : (
        <AccountsUnavailable />
      )}
    </AuthCard>
  );
}
