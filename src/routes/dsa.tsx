import { createFileRoute, Link } from "@tanstack/react-router";

import { DsaProfiles } from "@/components/DsaProfiles";
import { Bar, Chip, Panel, SectionHead, Stat } from "@/components/ui/primitives";
import { todayKey, weekDays, monthDays } from "@/lib/date";
import { countIn, countOn, trackStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { getTrack } from "@/lib/tracks";

export const Route = createFileRoute("/dsa")({
  head: () => ({
    meta: [
      { title: "DSA Hub - SDE Prep OS" },
      {
        name: "description",
        content:
          "Combined DSA view across Striver A2Z, Striver CP, LeetCode and Codeforces with solved counts by difficulty.",
      },
      { property: "og:title", content: "DSA Hub - SDE Prep OS" },
      {
        property: "og:description",
        content: "Striver A2Z, Striver CP, LeetCode and Codeforces in one view.",
      },
    ],
  }),
  component: DsaPage,
});

const KEYS = ["striver-a2z", "striver-cp", "leetcode", "codeforces"];

function DsaPage() {
  const { state } = useStore();
  const today = todayKey();
  const stats = KEYS.map((k) => trackStats(getTrack(k)!, state));
  const total = stats.reduce((s, t) => s + t.total, 0);
  const done = stats.reduce((s, t) => s + t.done, 0);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Problem solving</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">DSA hub</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every coding question you track, across all four sources.
        </p>
        <Bar className="mt-4" percent={total ? (done / total) * 100 : 0} accent="grape" />
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {done}/{total} questions solved
        </p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Solved today" value={countOn(state, today)} accent="mint" />
        <Stat label="Solved this week" value={countIn(state, weekDays(today))} accent="sun" />
        <Stat label="Solved this month" value={countIn(state, monthDays(today))} accent="sky" />
        <Stat label="Remaining" value={total - done} accent="coral" />
      </div>

      <DsaProfiles />

      <SectionHead title="By source" />
      <div className="grid gap-3 md:grid-cols-2">
        {stats.map((t) => (
          <Panel key={t.track.key} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <Link
                to="/tracks/$trackId"
                params={{ trackId: t.track.key }}
                className="text-base font-bold hover:underline"
              >
                {t.track.label}
              </Link>
              <Chip accent={t.track.accent}>{t.percent}%</Chip>
            </div>
            <Bar className="mt-2.5" percent={t.percent} accent={t.track.accent} />
            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[0.7rem] sm:grid-cols-4">
              {t.byDifficulty.map((d) => (
                <span
                  key={d.label}
                  className="rounded-md border-2 border-border bg-muted px-1.5 py-1 text-center"
                >
                  {d.label} {d.done}/{d.total}
                </span>
              ))}
              <span className="rounded-md border-2 border-border bg-mint/25 px-1.5 py-1 text-center">
                Total {t.done}/{t.total}
              </span>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
