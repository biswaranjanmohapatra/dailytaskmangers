import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Btn, Chip, Panel, SectionHead, inputClass } from "@/components/ui/primitives";
import { istDateKey } from "@/lib/clock";
import { profileUrl } from "@/lib/coding/handles";
import { syncText, useCoding } from "@/lib/coding/use-coding";
import { dsaStatus, matchAccepted } from "@/lib/daily-status";
import { trackStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { getTrack } from "@/lib/tracks";
import { isUsername, normalizeProfiles, takeuforwardUrl } from "@/lib/tracking-prefs";

function TakeuforwardName() {
  const { state, patchSettings } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const [draft, setDraft] = useState(profiles.takeuforward);
  const valid = draft === "" || isUsername(draft);
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) patchSettings({ profiles: { ...profiles, takeuforward: draft } });
      }}
    >
      <input
        className={inputClass}
        aria-label="takeuforward username"
        placeholder="takeuforward username"
        aria-invalid={!valid}
        autoCapitalize="none"
        value={draft}
        onChange={(e) => setDraft(e.target.value.trim())}
      />
      <Btn
        type="submit"
        size="sm"
        variant="outline"
        disabled={!valid || draft === profiles.takeuforward}
      >
        Save
      </Btn>
    </form>
  );
}

const linkClass = "text-sm font-semibold text-primary underline-offset-4 hover:underline break-all";

export function DsaProfiles() {
  const { state, today, setItemStatus } = useStore();
  const profiles = normalizeProfiles(state.settings.profiles);
  const dsa = dsaStatus(state, today);
  const a2z = trackStats(getTrack("striver-a2z")!, state);

  const { syncs } = useCoding();
  const sync = syncs.leetcode;
  const live = sync.stats;
  const recent = live?.recent.state === "ok" ? live.recent.data : null;
  const acceptedToday = recent?.filter((r) => istDateKey(r.at) === today) ?? [];
  // Only offers to mark: a solved problem never completes a task by itself.
  const matches = matchAccepted(state, today, recent?.flatMap((r) => r.slug ?? []) ?? []);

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
          {sync.username ? (
            <a
              className={linkClass}
              href={profileUrl("leetcode", sync.username)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {live?.username ?? sync.username}
            </a>
          ) : null}
          <div className="mt-2 text-sm" aria-live="polite">
            {!sync.username ? (
              <p className="text-muted-foreground">
                Connect your username to see your public progress here.
              </p>
            ) : live ? (
              <>
                <p>
                  <strong>{live.solved.total}</strong> solved
                  {live.solved.byDifficulty
                    ? `: ${live.solved.byDifficulty.easy} easy, ${live.solved.byDifficulty.medium} medium, ${live.solved.byDifficulty.hard} hard`
                    : ""}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {acceptedToday.length
                    ? `Accepted today: ${[...new Set(acceptedToday.map((r) => r.title))].join(", ")}.`
                    : recent
                      ? "No accepted submission today."
                      : "LeetCode shows no recent submissions for this profile, so mark today's problems yourself."}{" "}
                  {syncText(sync)}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">
                {syncText(sync)}
                {sync.error ? " Mark solved problems yourself in the tracker." : ""}
              </p>
            )}
          </div>
          <Link
            to={sync.username ? "/coding" : "/profile"}
            className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {sync.username ? "All coding stats" : "Connect LeetCode"}
          </Link>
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
              {profiles.takeuforward}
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
          <TakeuforwardName />
        </Panel>
      </div>
    </>
  );
}
