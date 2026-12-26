import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Segmented } from "@/components/coding/Segmented";
import { DayStack } from "@/components/DayStack";
import { TaskTable } from "@/components/TaskTable";
import { Bar } from "@/components/ui/primitives";
import { trustedNow } from "@/lib/clock";
import { codingStreak, combinedSolved } from "@/lib/coding/stats";
import { PLATFORM_LABEL, utcDay } from "@/lib/coding/types";
import { useCoding } from "@/lib/coding/use-coding";
import {
  END_DATE,
  TOTAL_DAYS,
  TOTAL_WEEKS,
  dayNumber,
  diffDays,
  prettyDate,
  todayKey,
  weekNumber,
  weekdayName,
} from "@/lib/date";
import { fmtHours, getDailyTargetHours, getTodayPlanForDate } from "@/lib/plan";
import { allTrackStats, dashboardSummary, weakestTracks } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { isDoneStatus } from "@/lib/tracks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard - SDE Prep OS" },
      {
        name: "description",
        content:
          "Dashboard for the 6-month SDE preparation plan: live today tasks, daily study metrics, streak tracking, and per-subject progress.",
      },
      { property: "og:title", content: "Dashboard - SDE Prep OS" },
      {
        property: "og:description",
        content: "Days remaining, hours, streaks and progress across every preparation subject.",
      },
    ],
  }),
  component: Dashboard,
});

const GROUPS = {
  dsa: ["striver-a2z", "striver-cp", "leetcode", "codeforces"],
  dev: ["html", "css", "javascript", "react", "sql", "python"],
  aptitude: ["quant", "logical", "verbal"],
  core: ["java", "dbms", "os", "cn", "cybersecurity", "oop", "system-design", "sde-notes"],
  career: ["development", "interview", "resume"],
};

const TABS: { id: "all" | keyof typeof GROUPS; label: string }[] = [
  { id: "all", label: "All" },
  { id: "dsa", label: "DSA" },
  { id: "dev", label: "Development" },
  { id: "aptitude", label: "Aptitude" },
  { id: "core", label: "Core CS" },
  { id: "career", label: "Career" },
];

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const more = "text-sm font-semibold text-primary underline-offset-4 hover:underline";

/** LeetCode and Codeforces in one row; everything else is on the coding page. */
function CodingStrip() {
  const { syncs, stats, connected } = useCoding();
  if (!connected.length) {
    return (
      <section className="panel flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div>
          <h2 className="text-lg font-bold">Coding stats</h2>
          <p className="text-sm text-muted-foreground">
            See your LeetCode and Codeforces progress next to your plan.
          </p>
        </div>
        <Link
          to="/profile"
          className="press rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold shadow-hard-sm"
        >
          Connect accounts
        </Link>
      </section>
    );
  }
  const streak = codingStreak(stats, utcDay(trustedNow()));
  const total = combinedSolved(stats);
  const loaded = connected.filter((p) => stats[p]);
  const figures = [
    ...loaded.map((p) => {
      const { solved, contests } = stats[p]!;
      const rating = contests.state === "ok" ? contests.data.rating : undefined;
      return {
        label: `${PLATFORM_LABEL[p]} solved`,
        value: `${solved.total}${solved.complete ? "" : "+"}`,
        note: rating === undefined ? "" : rating === null ? "No rating yet" : `Rating ${rating}`,
        color: `var(--${p})`,
      };
    }),
    ...(loaded.length > 1
      ? [{ label: "Both platforms", value: String(total), note: "Added together", color: "" }]
      : []),
    ...(streak.current !== null
      ? [
          {
            label: "Coding streak",
            value: days(streak.current),
            note: `Best ${days(streak.best!)}`,
            color: "",
          },
        ]
      : []),
  ];
  return (
    <section aria-labelledby="coding-title" className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="coding-title" className="text-lg font-bold">
          Coding stats
        </h2>
        <Link to="/coding" className={more}>
          Activity, topics and ratings
        </Link>
      </div>
      {figures.length ? (
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label}>
              <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                {f.color ? (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ background: f.color }}
                  />
                ) : null}
                {f.label}
              </dt>
              <dd className="mt-0.5 text-2xl font-bold tracking-tight">
                {f.value}
                {f.note ? (
                  <span className="block text-sm font-normal tracking-normal text-muted-foreground">
                    {f.note}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {connected.some((p) => syncs[p].loading)
            ? "Loading statistics"
            : "The platforms did not answer. Try again from the coding page."}
        </p>
      )}
    </section>
  );
}

export function Dashboard() {
  const { state } = useStore();
  const today = todayKey();
  const s = dashboardSummary(state, today);
  const allStats = allTrackStats(state);
  const weakest = weakestTracks(state, 3);
  const remaining = Math.max(0, diffDays(today, END_DATE));
  const targetHours = getDailyTargetHours(today);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");

  // Today's fixed tasks with carry-forward lifecycle
  const tasks = useMemo(() => getTodayPlanForDate(today, state), [today, state]);
  const finished = tasks.filter((t) =>
    isDoneStatus(state.items[t.trackKey]?.[t.originalItemId]?.status),
  );
  const doneHours = (finished.reduce((n, t) => n + t.minutes, 0) / 60).toFixed(1);
  const shown =
    tab === "all" ? allStats : allStats.filter((t) => GROUPS[tab].includes(t.track.key));
  const linkOf = (key: string) =>
    (key === "striver-a2z" ? "/questions" : `/tracks/${key}`) as "/questions";
  const name = state.settings.displayName;

  const figures = [
    {
      label: "Today",
      value: `${doneHours} of ${targetHours} h`,
      note: `${finished.length} of ${tasks.length} tasks`,
    },
    { label: "Study streak", value: days(s.current), note: `Best ${days(s.longest)}` },
    {
      label: `Week ${weekNumber(today)} of ${TOTAL_WEEKS}`,
      value: fmtHours(s.doneWeek),
      note: `${s.completedWeek} items finished`,
    },
    {
      label: "This month",
      value: `${s.completedMonth} items`,
      note: s.marksToday !== undefined ? `Marks today ${s.marksToday}/100` : "No marks today",
    },
  ];

  return (
    <div className="space-y-5">
      <header className="panel flex items-center justify-between gap-4 p-4 sm:px-6 sm:py-5">
        <div className="min-w-0 flex-1">
          {name ? <p className="mb-1 truncate text-base font-semibold">{name}</p> : null}
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
            Day {dayNumber(today)}
            <span className="ml-2 text-lg font-medium tracking-normal text-muted-foreground sm:text-2xl">
              of {TOTAL_DAYS}
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {weekdayName(today)}, {prettyDate(today)}. {days(remaining)} left.
          </p>
          <div className="mt-4 max-w-md">
            <Bar percent={s.overall.percent} />
            <p className="mt-1.5 text-sm">
              <strong>{s.overall.percent}%</strong>
              <span className="text-muted-foreground">
                {" "}
                of the plan, {s.overall.done} of {s.overall.total} topics
              </span>
            </p>
          </div>
        </div>
        <DayStack
          done={finished.length}
          total={tasks.length}
          className="max-[380px]:-mr-4 sm:mr-6"
        />
      </header>

      <section aria-labelledby="tasks-title">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 px-1">
          <h2 id="tasks-title" className="text-lg font-bold">
            Today's tasks
            <span className="ml-2 text-sm font-medium text-muted-foreground" aria-live="polite">
              {finished.length} of {tasks.length} finished
            </span>
          </h2>
          <Link to="/today" className={more}>
            Open today's plan
          </Link>
        </div>
        <TaskTable tasks={tasks} />
      </section>

      <section aria-label="Study progress" className="panel p-4 sm:p-5">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label}>
              <dt className="text-sm text-muted-foreground">{f.label}</dt>
              <dd className="mt-0.5 text-2xl font-bold tracking-tight">
                {f.value}
                <span className="block text-sm font-normal tracking-normal text-muted-foreground">
                  {f.note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <CodingStrip />

      <section aria-labelledby="subjects-title" className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="subjects-title" className="text-lg font-bold">
            Subjects
          </h2>
          <Segmented label="Subject group" options={TABS} value={tab} onChange={setTab} />
        </div>
        <ul className="mt-3 grid gap-x-8 md:grid-cols-2">
          {shown.map((t) => (
            <li key={t.track.key}>
              <Link
                to={linkOf(t.track.key)}
                title={t.track.description}
                className="-mx-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted"
              >
                <span className="truncate text-sm font-semibold">{t.track.label}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {t.done} of {t.total}
                  {t.attempted ? `, ${t.attempted} started` : ""}
                </span>
                <Bar percent={t.percent} className="col-span-2 h-1.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="attention-title" className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="attention-title" className="text-lg font-bold">
            Least progress so far
          </h2>
          <Link to="/reviews" className={more}>
            Revision queue
          </Link>
        </div>
        <ul className="mt-2 grid gap-x-8 sm:grid-cols-3">
          {weakest.map((t) => (
            <li key={t.track.key}>
              <Link
                to={linkOf(t.track.key)}
                className="-mx-2 block rounded-lg px-2 py-2 transition-colors hover:bg-muted"
              >
                <span className="block text-sm font-semibold">{t.track.label}</span>
                <span className="text-sm text-muted-foreground">
                  {t.remaining} {t.track.unit} open, {t.percent}% done
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
