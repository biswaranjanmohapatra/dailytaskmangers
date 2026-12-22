import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Btn, Chip, Panel, SectionHead, inputClass } from "@/components/ui/primitives";
import { istDateKey } from "@/lib/clock";
import { dsaStatus, matchAccepted } from "@/lib/daily-status";
import type { LeetCodeResult } from "@/lib/leetcode";
import { trackStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { getTrack } from "@/lib/tracks";
import {
  isUsername,
  leetcodeUrl,
  normalizeProfiles,
  takeuforwardUrl,
  type ProfilePrefs,
} from "@/lib/tracking-prefs";

function ProfileName({ field, label }: { field: keyof ProfilePrefs; label: string }) {
  const { state, patchSettings } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const [draft, setDraft] = useState(profiles[field]);
  const valid = draft === "" || isUsername(draft);
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) patchSettings({ profiles: { ...profiles, [field]: draft } });
      }}
    >
      <input
        className={inputClass}
        aria-label={label}
        aria-invalid={!valid}
        autoCapitalize="none"
        value={draft}
        onChange={(e) => setDraft(e.target.value.trim())}
      />
      <Btn type="submit" size="sm" variant="outline" disabled={!valid || draft === profiles[field]}>
        Save
      </Btn>
    </form>
  );
}

const linkClass = "text-sm font-bold text-blue-700 underline break-all dark:text-blue-400";

export function DsaProfiles() {
  const { state, today, setItemStatus } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const dsa = dsaStatus(state, today);
  const a2z = trackStats(getTrack("striver-a2z")!, state);

  const query = useQuery({
    queryKey: ["leetcode", profiles.leetcode],
    enabled: profiles.leetcode !== "",
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: async () =>
      (await (
        await fetch(`/api/leetcode?user=${encodeURIComponent(profiles.leetcode)}`)
      ).json()) as LeetCodeResult,
  });
  const live = query.data?.ok ? query.data.profile : null;
  const problem =
    query.data && !query.data.ok && query.data.reason === "not-found"
      ? "LeetCode has no public profile with this name."
      : "LeetCode progress could not be retrieved right now. Mark solved problems yourself in the tracker.";
  const acceptedToday = live?.recent.filter((r) => istDateKey(r.at) === today) ?? [];
  const matches = matchAccepted(state, today, live?.recent.map((r) => r.slug) ?? []);

  return (
    <>
      <SectionHead
        title="Profiles and today's target"
        sub="Hourly DSA reminders stop once today's DSA is finished."
        right={
          <Chip accent={dsa.done ? "mint" : "sun"}>
            Today {dsa.solved}/{dsa.target} DSA {dsa.done ? "done" : "pending"}
          </Chip>
        }
      />
      {matches.length > 0 ? (
        <Panel className="p-4">
          <p className="text-sm font-bold">Accepted on LeetCode, still open in today's plan</p>
          <ul className="mt-2 space-y-2">
            {matches.map((m) => (
              <li
                key={`${m.trackKey}:${m.itemId}`}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                {m.title}
                <Btn size="sm" onClick={() => setItemStatus(m.trackKey, m.itemId, "Solved")}>
                  Mark solved
                </Btn>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        <Panel className="p-4">
          <h3 className="text-base font-bold">LeetCode</h3>
          {profiles.leetcode ? (
            <a
              className={linkClass}
              href={leetcodeUrl(profiles.leetcode)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {profiles.leetcode} ↗
            </a>
          ) : null}
          <div className="mt-2 text-sm" aria-live="polite">
            {!profiles.leetcode ? (
              <p className="text-muted-foreground">Add your username to see public progress.</p>
            ) : query.isPending ? (
              <p className="text-muted-foreground">Checking LeetCode…</p>
            ) : live ? (
              <>
                <p>
                  <strong>{live.solved.all}</strong> solved · Easy {live.solved.easy} · Medium{" "}
                  {live.solved.medium} · Hard {live.solved.hard}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {acceptedToday.length
                    ? `Accepted today: ${[...new Set(acceptedToday.map((r) => r.title))].join(", ")}`
                    : live.recent.length
                      ? "No accepted submission today."
                      : "LeetCode shows no recent submissions publicly for this profile, so mark today's problems yourself."}{" "}
                  From your public LeetCode profile.
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">{problem}</p>
            )}
          </div>
          <ProfileName field="leetcode" label="LeetCode username" />
        </Panel>
        <Panel className="p-4">
          <h3 className="text-base font-bold">Striver A2Z</h3>
          {profiles.takeuforward ? (
            <a
              className={linkClass}
              href={takeuforwardUrl(profiles.takeuforward)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {profiles.takeuforward} ↗
            </a>
          ) : null}
          <p className="mt-2 text-sm">
            <strong>
              {a2z.done}/{a2z.total}
            </strong>{" "}
            marked solved here
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            takeuforward has no public progress feed, so this counts what you mark in this app.
          </p>
          <ProfileName field="takeuforward" label="takeuforward username" />
        </Panel>
      </div>
    </>
  );
}
