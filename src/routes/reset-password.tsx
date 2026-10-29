import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { AuthCard, AuthForm, AuthLink } from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: `Choose a new password — ${APP_NAME}` }] }),
  component: ResetPasswordPage,
});

/** Landing page of the reset email: the link signs the user in, then they set a new password. */
function ResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <AuthCard title="Choose a new password">Checking your reset link…</AuthCard>;
  }
  if (!session) {
    return (
      <AuthCard
        title="Link expired"
        intro="This reset link is invalid or has expired."
        footer={<AuthLink to="/forgot-password">Send a new link</AuthLink>}
      >
        <p className="text-sm">
          Request a new password-reset email and open its link on this device.
        </p>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" intro={`Signed in as ${session.user.email ?? "you"}.`}>
      <AuthForm
        fields={{ password: "new", confirm: true }}
        submitLabel="Update password"
        busyLabel="Updating…"
        onSubmit={async ({ password }) => {
          const result = await updatePassword(password);
          if (result.ok) setTimeout(() => void navigate({ to: "/" }), 1200);
          return result;
        }}
      />
    </AuthCard>
  );
}
