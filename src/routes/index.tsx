import { createFileRoute, Link } from "@tanstack/react-router";

import { Bar, Chip, Eyebrow, Panel, SectionHead, Stat } from "@/components/ui/primitives";
import { END_DATE, TOTAL_DAYS, TOTAL_WEEKS, dayNumber, diffDays, monthLabel, prettyDate, todayKey, weekNumber } from "@/lib/date";
import { fmtHours } from "@/lib/plan";
import { allTrackStats, dashboardSummary, weakestTracks } from "@/lib/stats";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — SDE Prep OS" },
      {
        name: "description",
        content:
          "Live dashboard of days remaining, study hours, streaks and per-subject progress for the 6-month SDE preparation plan.",
      },
      { property: "og:title", content: "Dashboard — SDE Prep OS" },
      {
        property: "og:description",
        content: "Days remaining, hours, streaks and progress across every preparation subject.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { state } = useStore();
  const today = todayKey();
  const s = dashboardSummary(state, today);
  const stats = allTrackStats(state);
  const weakest = weakestTracks(state, 3);
  const remaining = Math.max(0, diffDays(today, END_DATE));

  return (
    <div className="space-y-5">
      <Panel className="relative overflow-hidden p-5">
        <span className="absolute inset-x-0 top-0 h-2 bg-coral" />
        <Eyebrow>6-month mission control</Eyebrow>
        <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          Day {dayNumber(today)} of {TOTAL_DAYS}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {prettyDate(today)} · Week {weekNumber(today)} of {TOTAL_WEEKS} · {monthLabel(today)}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip accent="coral">{remaining} days remaining</Chip>
          <Chip accent="grape">
            {s.overall.done}/{s.overall.total} items done
          </Chip>
          <Chip accent="mint">🔥 {s.current} day streak</Chip>
          <Chip accent="sun">Longest {s.longest}</Chip>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex justify-between font-mono text-xs">
            <span>Overall progress</span>
            <span>{s.overall.percent}%</span>
          </div>
          <Bar percent={s.overall.percent} accent="grape" />
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Today target" value={fmtHours(s.targetToday)} accent="coral" sub="From your settings" />
        <Stat label="Today completed" value={fmtHours(s.doneToday)} accent="mint" sub={`${s.completedToday} items finished`} />
        <Stat label="Today remaining" value={fmtHours(s.remainingToday)} accent="sun" />
        <Stat label="Today marks" value={s.marksToday ?? "—"} accent="pink" sub="Log it on the Today page" />
        <Stat label="Weekly target" value={fmtHours(s.targetWeek)} accent="grape" />
        <Stat label="Weekly completed" value={fmtHours(s.doneWeek)} accent="mint" sub={`${s.completedWeek} items this week`} />
        <Stat label="Weekly remaining" value={fmtHours(s.remainingWeek)} accent="sun" />
        <Stat label="This month" value={fmtHours(s.monthMinutes)} accent="sky" sub={`${s.completedMonth} items this month`} />
      </div>

      <SectionHead
        title="Subject progress"
        sub="Every track with completed, pending and completion percentage."
        right={
          <Link
            to="/today"
            className="press rounded-lg border-2 border-border bg-lime px-3 py-1.5 text-sm font-bold text-lime-foreground shadow-hard-sm"
          >
            Open today's plan →
          </Link>
        }
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {stats.map((t) => (
          <Panel key={t.track.key} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link
                  to="/tracks/$trackId"
                  params={{ trackId: t.track.key }}
                  className="text-base font-bold hover:underline"
                >
                  {t.track.label}
                </Link>
                <p className="font-mono text-[0.7rem] text-muted-foreground">
                  {t.total} {t.track.unit}
                </p>
              </div>
              <Chip accent={t.track.accent}>{t.percent}%</Chip>
            </div>
            <Bar className="mt-2.5" percent={t.percent} accent={t.track.accent} />
            <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-[0.7rem]">
              <span className="rounded-md border-2 border-border bg-mint/25 px-1.5 py-1 text-center">
                ✓ {t.done}
              </span>
              <span className="rounded-md border-2 border-border bg-sun/25 px-1.5 py-1 text-center">
                ◐ {t.attempted}
              </span>
              <span className="rounded-md border-2 border-border bg-muted px-1.5 py-1 text-center">
                ○ {t.remaining}
              </span>
            </div>
            {t.byDifficulty.length ? (
              <p className="mt-2 font-mono text-[0.65rem] text-muted-foreground">
                {t.byDifficulty.map((d) => `${d.label} ${d.done}/${d.total}`).join(" · ")}
              </p>
            ) : null}
          </Panel>
        ))}
      </div>

      <SectionHead title="Needs attention" sub="Lowest completion first — spend your next sessions here." />
      <div className="grid gap-3 md:grid-cols-3">
        {weakest.map((t) => (
          <Panel key={t.track.key} className="p-4">
            <Chip accent={t.track.accent}>{t.percent}% done</Chip>
            <p className="mt-2 text-base font-bold">{t.track.label}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t.remaining} {t.track.unit} still pending
            </p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
