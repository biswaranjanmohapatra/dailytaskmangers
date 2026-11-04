import { createFileRoute } from "@tanstack/react-router";

import { Bar, Chip, Panel, SectionHead, Stat } from "@/components/ui/primitives";
import { ALL_DAYS, PLAN_MONTHS, TOTAL_WEEKS, monthLabel, todayKey, weekDays } from "@/lib/date";
import { fmtHours, weekTargetMinutes } from "@/lib/plan";
import {
  allTrackStats,
  completionsByDay,
  countIn,
  loggedMinutesIn,
  overallProgress,
  streaks,
  weakestTracks,
} from "@/lib/stats";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics - SDE Prep OS" },
      {
        name: "description",
        content:
          "Weekly and monthly analytics: items completed, hours studied, strongest and weakest subjects.",
      },
      { property: "og:title", content: "Analytics - SDE Prep OS" },
      { property: "og:description", content: "Weekly and monthly trends across your preparation." },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { state } = useStore();
  const today = todayKey();
  const overall = overallProgress(state);
  const stats = allTrackStats(state).sort((a, b) => b.percent - a.percent);
  const byDay = completionsByDay(state);
  const streak = streaks(state);

  const weeks = Array.from({ length: TOTAL_WEEKS }, (_, i) => ALL_DAYS.slice(i * 7, i * 7 + 7)).map(
    (days, i) => ({
      week: i + 1,
      days,
      completed: days.reduce((s, d) => s + (byDay[d] ?? 0), 0),
      minutes: loggedMinutesIn(state, days),
      target: weekTargetMinutes(state.settings.slots, days),
    }),
  );
  const maxWeek = Math.max(1, ...weeks.map((w) => w.completed));
  const thisWeek = weekDays(today);

  return (
    <div className="space-y-5">
      <Panel className="p-5">
        <p className="eyebrow">Insights</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Analytics</h1>
        <Bar className="mt-4" percent={overall.percent} accent="grape" />
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {overall.done}/{overall.total} tracked items completed
        </p>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Current streak" value={`${streak.current}d`} accent="mint" />
        <Stat label="Longest streak" value={`${streak.longest}d`} accent="sun" />
        <Stat
          label="This week"
          value={countIn(state, thisWeek)}
          accent="grape"
          sub={fmtHours(loggedMinutesIn(state, thisWeek))}
        />
        <Stat
          label="Total hours logged"
          value={fmtHours(loggedMinutesIn(state, ALL_DAYS))}
          accent="sky"
        />
      </div>

      <SectionHead title="Weekly output" sub="Items completed per week of the plan." />
      <Panel className="p-4">
        <div className="flex items-end gap-1 overflow-x-auto pb-1">
          {weeks.map((w) => (
            <div key={w.week} className="flex w-6 shrink-0 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md border-2 border-border bg-lime"
                style={{ height: `${8 + (w.completed / maxWeek) * 110}px` }}
                title={`Week ${w.week}: ${w.completed} items, ${fmtHours(w.minutes)}`}
              />
              <span className="font-mono text-[0.55rem] text-muted-foreground">{w.week}</span>
            </div>
          ))}
        </div>
      </Panel>

      <SectionHead title="Monthly output" />
      <div className="grid gap-3 sm:grid-cols-3">
        {PLAN_MONTHS.map((m) => {
          const days = ALL_DAYS.filter((d) => d.startsWith(m));
          return (
            <Panel key={m} className="p-4">
              <p className="text-sm font-bold">{monthLabel(`${m}-01`)}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Chip accent="mint">✓ {countIn(state, days)}</Chip>
                <Chip accent="sky">{fmtHours(loggedMinutesIn(state, days))}</Chip>
              </div>
            </Panel>
          );
        })}
      </div>

      <SectionHead title="Subject ranking" sub="Strongest at the top, weakest at the bottom." />
      <Panel className="space-y-2 p-4">
        {stats.map((t) => (
          <div key={t.track.key} className="flex items-center gap-3">
            <span className="w-32 shrink-0 truncate text-sm font-bold">{t.track.label}</span>
            <Bar percent={t.percent} accent={t.track.accent} />
            <span className="w-20 shrink-0 text-right font-mono text-xs">
              {t.done}/{t.total}
            </span>
          </div>
        ))}
      </Panel>

      <SectionHead title="Focus next" />
      <div className="grid gap-3 sm:grid-cols-3">
        {weakestTracks(state, 3).map((t) => (
          <Panel key={t.track.key} className="p-4">
            <Chip accent="coral">{t.percent}%</Chip>
            <p className="mt-2 text-base font-bold">{t.track.label}</p>
            <p className="text-sm text-muted-foreground">{t.remaining} pending</p>
          </Panel>
        ))}
      </div>
    </div>
  );
}
