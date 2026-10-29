import { createFileRoute } from "@tanstack/react-router";

import { AuthCard, AuthForm, AuthLink } from "@/components/AuthForm";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: `Create account — ${APP_NAME}` }] }),
  component: SignupPage,
});

function SignupPage() {
  const { signUp } = useAuth();

  return (
    <AuthCard
      title="Create your account"
      intro="Progress you already have on this device is copied into the new account the first time you sign in."
      footer={
        <>
          Already registered? <AuthLink to="/login">Sign in</AuthLink>
        </>
      }
    >
      <AuthForm
        fields={{ email: true, password: "new", confirm: true }}
        submitLabel="Create account"
        // With email confirmation off, Supabase signs the user in and AppShell moves on.
        onSubmit={({ email, password }) => signUp(email, password)}
      />
    </AuthCard>
  );
}
