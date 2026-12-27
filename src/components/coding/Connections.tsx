import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Btn, inputClass } from "@/components/ui/primitives";
import { parseHandle, profileUrl } from "@/lib/coding/handles";
import {
  PLATFORMS,
  PLATFORM_LABEL,
  type FailReason,
  type Platform,
  type ProfilePreview,
} from "@/lib/coding/types";
import {
  CodingError,
  FAIL_TEXT,
  syncText,
  useCoding,
  usePreview,
  type PlatformSync,
} from "@/lib/coding/use-coding";
import { useStore } from "@/lib/store";
import { linkProfile, normalizeProfiles } from "@/lib/tracking-prefs";

type Step =
  | { at: "view" }
  | { at: "edit"; checking?: boolean; error?: string }
  | { at: "confirm"; preview: ProfilePreview };

function Account({ platform, sync }: { platform: Platform; sync: PlatformSync }) {
  const { state, patchSettings } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const check = usePreview();
  const [step, setStep] = useState<Step>({ at: "view" });
  const [text, setText] = useState("");
  /** Only the latest check may answer: an older one could offer the wrong account. */
  const latest = useRef(0);
  const field = useRef<HTMLInputElement>(null);
  const name = PLATFORM_LABEL[platform];
  const { username } = sync;
  const previous = profiles.previous?.[platform];
  const inputId = `account-${platform}`;

  useEffect(() => {
    if (step.at === "edit") field.current?.focus();
  }, [step.at]);

  const save = (next: string) => {
    patchSettings({ profiles: linkProfile(profiles, platform, next) });
    setStep({ at: "view" });
    setText("");
  };
  const lookUp = async (input: string) => {
    const handle = parseHandle(platform, input);
    if (!handle) {
      setStep({ at: "edit", error: `Enter a ${name} username or the address of its profile.` });
      return;
    }
    const mine = ++latest.current;
    setStep({ at: "edit", checking: true });
    try {
      const preview = await check(platform, handle);
      if (latest.current === mine) setStep({ at: "confirm", preview });
    } catch (e) {
      const reason: FailReason = e instanceof CodingError ? e.reason : "unavailable";
      if (latest.current === mine) setStep({ at: "edit", error: FAIL_TEXT[reason] });
    }
  };
  const cancel = () => {
    latest.current++;
    setStep({ at: "view" });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void lookUp(text);
  };

  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-[3px]"
              style={{ background: `var(--${platform})` }}
            />
            {name}
          </h3>
          {username ? (
            <>
              <a
                href={profileUrl(platform, sync.stats?.username ?? username)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold break-all text-blue-600 dark:text-blue-400 underline-offset-4 hover:underline"
              >
                {sync.stats?.username ?? username}
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="sr-only">, opens {name}</span>
              </a>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400" aria-live="polite">
                {syncText(sync)}
              </p>
            </>
          ) : step.at === "view" ? (
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Not connected.</p>
          ) : null}
        </div>
        {step.at === "view" ? (
          <div className="flex flex-wrap gap-2">
            {username ? (
              <>
                <Btn
                  size="sm"
                  variant="soft"
                  onClick={() => {
                    setText(username);
                    setStep({ at: "edit" });
                  }}
                >
                  Change
                </Btn>
                <Btn size="sm" variant="soft" onClick={() => save("")}>
                  Disconnect
                </Btn>
              </>
            ) : (
              <>
                {previous ? (
                  <Btn
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      setText(previous);
                      void lookUp(previous);
                    }}
                  >
                    Reconnect {previous}
                  </Btn>
                ) : null}
                <Btn variant="blue" size="sm" onClick={() => setStep({ at: "edit" })}>
                  Connect {name}
                </Btn>
              </>
            )}
          </div>
        ) : null}
      </div>

      {step.at === "edit" ? (
        <form onSubmit={submit} className="mt-3 max-w-lg" noValidate>
          <label htmlFor={inputId} className="text-sm font-medium">
            {name} username or profile address
          </label>
          <div className="mt-1 flex flex-wrap gap-2">
            <input
              ref={field}
              id={inputId}
              className={`${inputClass} min-w-48 flex-1`}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-invalid={!!step.error}
              aria-describedby={`${inputId}-note`}
            />
            <Btn variant="blue" type="submit" disabled={step.checking || !text.trim()}>
              {step.checking ? "Looking up" : "Find profile"}
            </Btn>
            <Btn variant="ghost" onClick={cancel}>
              Cancel
            </Btn>
          </div>
          <p
            id={`${inputId}-note`}
            role={step.error ? "alert" : undefined}
            className={
              step.error
                ? "mt-1.5 text-sm font-medium text-destructive"
                : "mt-1.5 text-sm text-gray-500 dark:text-zinc-400"
            }
          >
            {step.error ?? "Only public information is read. No password is needed."}
          </p>
        </form>
      ) : null}

      {step.at === "confirm" ? (
        <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50/70 dark:border-zinc-800 dark:bg-zinc-800/50 flex max-w-lg flex-wrap items-center gap-4 p-3.5">
          <Avatar key={step.preview.username} preview={step.preview} />
          <div className="min-w-0 flex-1">
            <p className="font-bold break-all">{step.preview.username}</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400">
              {[step.preview.name, ...step.preview.facts].filter(Boolean).join(", ")}
            </p>
          </div>
          <div className="flex gap-2">
            <Btn variant="blue" onClick={() => save(step.preview.username)}>
              Connect this account
            </Btn>
            <Btn variant="ghost" onClick={() => setStep({ at: "edit" })}>
              Back
            </Btn>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function Avatar({ preview }: { preview: ProfilePreview }) {
  const [broken, setBroken] = useState(false);
  return preview.avatar && !broken ? (
    <img
      src={preview.avatar}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="h-12 w-12 rounded-lg object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 dark:bg-zinc-800 text-lg font-bold"
    >
      {preview.username.charAt(0).toUpperCase()}
    </span>
  );
}

/** Connect, change, disconnect and reconnect the user's own LeetCode and Codeforces accounts. */
export function Connections({ syncs }: { syncs: ReturnType<typeof useCoding>["syncs"] }) {
  return (
    <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
      {PLATFORMS.map((p) => (
        <Account key={p} platform={p} sync={syncs[p]} />
      ))}
    </ul>
  );
}
