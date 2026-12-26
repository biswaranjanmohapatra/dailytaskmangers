import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Connections } from "@/components/coding/Connections";
import { Btn, inputClass } from "@/components/ui/primitives";
import { useAuth } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { useCoding } from "@/lib/coding/use-coding";
import { useStore } from "@/lib/store";
import { NAME_MAX, normalizeName } from "@/lib/tracking-prefs";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: `Profile - ${APP_NAME}` },
      { name: "description", content: "Your display name and connected coding accounts." },
    ],
  }),
  component: ProfilePage,
});

function DisplayName() {
  const { state, patchSettings } = useStore();
  const saved = state.settings.displayName ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { user } = useAuth();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    patchSettings({ displayName: normalizeName(draft) || undefined });
    setDraft(null);
    setDone(true);
  };

  return (
    <section aria-labelledby="name-title" className="panel p-4 sm:p-5">
      <h2 id="name-title" className="text-lg font-bold">
        Your name
      </h2>
      {draft === null ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xl font-semibold break-words">{saved || "No name yet"}</p>
            {user?.email ? <p className="text-sm text-muted-foreground">{user.email}</p> : null}
            <p role="status" className="text-sm text-muted-foreground">
              {done ? "Saved." : ""}
            </p>
          </div>
          <Btn
            variant="outline"
            onClick={() => {
              setDraft(saved);
              setDone(false);
            }}
          >
            Edit profile
          </Btn>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-2 max-w-lg">
          <label htmlFor="display-name" className="text-sm font-medium">
            Display name
          </label>
          <input
            id="display-name"
            autoFocus
            className={`${inputClass} mt-1`}
            maxLength={NAME_MAX}
            autoComplete="name"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p className="mt-1.5 text-sm text-muted-foreground">
            Shown to you on the dashboard and in the header. Leave it empty to show no name.
          </p>
          <div className="mt-3 flex gap-2">
            <Btn type="submit">Save changes</Btn>
            <Btn variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Btn>
          </div>
        </form>
      )}
    </section>
  );
}

function ProfilePage() {
  const { syncs, connected } = useCoding();
  const { session } = useAuth();
  return (
    <div className="max-w-3xl space-y-5">
      <header className="px-1 pt-1">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Profile</h1>
        <p className="mt-2 text-muted-foreground">
          {session
            ? "Saved to your account, so it is the same on every device."
            : "Saved on this device."}
        </p>
      </header>
      <DisplayName />
      <section aria-labelledby="accounts-title" className="panel p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="accounts-title" className="text-lg font-bold">
            Coding accounts
          </h2>
          {connected.length ? (
            <Link to="/coding" className="text-sm font-semibold text-primary hover:underline">
              See your coding stats
            </Link>
          ) : null}
        </div>
        <Connections syncs={syncs} />
        <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
          Connecting links a public username to your statistics. It does not prove that the account
          is yours, and it never changes your study tasks or their history.
        </p>
      </section>
    </div>
  );
}
