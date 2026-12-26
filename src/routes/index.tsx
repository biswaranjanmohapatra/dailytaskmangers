import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { TaskTable } from "@/components/TaskTable";
import { PlanStage } from "@/components/three/PlanStage";
import { softBtn } from "@/components/ui/primitives";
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
  monthLabel,
  prettyDate,
  todayKey,
  weekNumber,
  weekdayName,
  isWeekend,
} from "@/lib/date";
import { fmtHours, getDailyTargetHours, getTodayPlanForDate } from "@/lib/plan";
import { allTrackStats, dashboardSummary, weakestTracks } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { isDoneStatus } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard - SDE Prep OS" },
      {
        name: "description",
        content:
          "Mission control dashboard for the 6-month SDE preparation plan: live today tasks, daily study metrics, streak tracking, and per-subject progress.",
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

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const more =
  "text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300";
const eyebrow = "text-[11px] font-bold uppercase tracking-wider";

/** LeetCode and Codeforces in one row; everything else is on the coding page. */
function CodingStrip() {
  const { syncs, stats, connected } = useCoding();
  if (!connected.length) {
    return (
      <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Coding stats</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            See your LeetCode and Codeforces progress next to your plan.
          </p>
        </div>
        <Link to="/profile" className={cn(softBtn, "px-3.5 py-2 text-xs font-bold")}>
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
    <section aria-labelledby="coding-title" className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="coding-title" className="text-base font-bold text-gray-900 dark:text-white">
          Coding stats
        </h2>
        <Link to="/coding" className={more}>
          Activity, topics and ratings
        </Link>
      </div>
      {figures.length ? (
        <dl className="rise mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {figures.map((f) => (
            <div
              key={f.label}
              className="lift rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40"
            >
              <dt
                className={cn(
                  eyebrow,
                  "flex items-center gap-1.5 text-gray-500 dark:text-zinc-400",
                )}
              >
                {f.color ? (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ background: f.color }}
                  />
                ) : null}
                {f.label}
              </dt>
              <dd className="mt-1 font-mono text-2xl font-extrabold text-gray-900 dark:text-white">
                {f.value}
                {f.note ? (
                  <span className="block font-sans text-xs font-normal text-gray-500 dark:text-zinc-400">
                    {f.note}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-xs text-gray-500 dark:text-zinc-400" role="status">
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

  const [activeTab, setActiveTab] = useState<
    "all" | "dsa" | "dev" | "aptitude" | "core" | "career"
  >("all");

  // Today's fixed tasks with carry-forward lifecycle
  const todayTasks = useMemo(() => getTodayPlanForDate(today, state), [today, state]);

  // Completed task count
  const completedTodayCount = useMemo(() => {
    let count = 0;
    todayTasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (isDoneStatus(rec?.status)) count++;
    });
    return count;
  }, [todayTasks, state.items]);

  // Completed study minutes
  const completedTodayMinutes = useMemo(() => {
    let mins = 0;
    todayTasks.forEach((t) => {
      const rec = state.items[t.trackKey]?.[t.originalItemId];
      if (isDoneStatus(rec?.status)) mins += t.minutes;
    });
    return mins;
  }, [todayTasks, state.items]);

  const completedTodayHours = (completedTodayMinutes / 60).toFixed(1);

  // Grouped Track Stats
  const categorizedStats = useMemo(() => {
    const dsaKeys = ["striver-a2z", "striver-cp", "leetcode", "codeforces"];
    const devKeys = ["html", "css", "javascript", "react", "sql", "python"];
    const aptitudeKeys = ["quant", "logical", "verbal"];
    const coreKeys = [
      "java",
      "dbms",
      "os",
      "cn",
      "cybersecurity",
      "oop",
      "system-design",
      "sde-notes",
    ];
    const careerKeys = ["development", "interview", "resume"];

    return {
      dsa: allStats.filter((t) => dsaKeys.includes(t.track.key)),
      dev: allStats.filter((t) => devKeys.includes(t.track.key)),
      aptitude: allStats.filter((t) => aptitudeKeys.includes(t.track.key)),
      core: allStats.filter((t) => coreKeys.includes(t.track.key)),
      career: allStats.filter((t) => careerKeys.includes(t.track.key)),
    };
  }, [allStats]);

  const displayedStats = useMemo(() => {
    if (activeTab === "all") return allStats;
    return categorizedStats[activeTab] || allStats;
  }, [activeTab, allStats, categorizedStats]);

  return (
    <div className="space-y-6 text-gray-900 dark:text-zinc-100">
      {/* ─── 1. MISSION CONTROL HERO ──────────────────────── */}
      <div className="card relative overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              <span>6-MONTH SDE ROADMAP MISSION CONTROL</span>
            </div>

            {state.settings.displayName ? (
              <p className="truncate text-sm font-bold text-gray-700 dark:text-zinc-200">
                {state.settings.displayName}
              </p>
            ) : null}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              Day {dayNumber(today)}{" "}
              <span className="font-normal text-gray-500 dark:text-zinc-400">/ {TOTAL_DAYS}</span>
            </h1>

            <p className="text-xs sm:text-sm text-gray-600 dark:text-zinc-400">
              {weekdayName(today)}, {prettyDate(today)} · Week {weekNumber(today)} of {TOTAL_WEEKS}{" "}
              · {monthLabel(today)} ·{" "}
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {isWeekend(today) ? "Weekend 8h Session" : "Weekday 5h Session"}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/20 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {remaining} Days Remaining
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                🔥 {s.current} Day Streak (Best: {s.longest})
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-blue-500/20 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
                ✓ {s.overall.done} of {s.overall.total} Finished
              </span>
            </div>
          </div>

          {/* Overall Progress Gauge Card */}
          <div className="w-full lg:w-80 rounded-xl border border-gray-200 bg-gray-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                Total Prep Progress
              </span>
              <span className="text-lg font-mono font-extrabold text-blue-600 dark:text-blue-400">
                {s.overall.percent}%
              </span>
            </div>

            <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 transition-all duration-700"
                style={{ width: `${s.overall.percent}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-zinc-400">
              <span>{s.overall.done} Completed</span>
              <span>{s.overall.total - s.overall.done} Remaining</span>
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                to="/today"
                className="flex-1 text-center rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-xs"
              >
                Today's Plan →
              </Link>
              <Link
                to="/questions"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                Striver A2Z
              </Link>
            </div>
          </div>
        </div>

        <div className="stage-floor border-t border-gray-100 dark:border-zinc-800">
          <PlanStage state={state} today={today} />
        </div>
      </div>

      {/* ─── 2. TODAY'S QUICK FOCUS WIDGET (3-4 TASK PREVIEW) ─── */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Today's Fixed Daily Focus ({todayTasks.length} Tasks)
              </h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Interactive checklist for today ({completedTodayCount}/{todayTasks.length} done ·{" "}
              {completedTodayHours}/{targetHours}h). Mark tasks directly here!
            </p>
          </div>

          <Link
            to="/today"
            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Open Full Today Plan ↗
          </Link>
        </div>

        <TaskTable tasks={todayTasks} />
      </div>

      {/* ─── 3. STUDY METRICS CARDS ───────────────────────── */}
      <div className="rise grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Today Target & Hours */}
        <div className="lift rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Today Target
            </span>
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              {targetHours} Hours
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-gray-900 dark:text-white">
            {completedTodayHours}{" "}
            <span className="text-sm font-normal text-gray-500 dark:text-zinc-400">
              / {targetHours}h
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            {completedTodayCount} of {todayTasks.length} daily tasks finished
          </p>
        </div>

        {/* Streak Stats */}
        <div className="lift rounded-2xl border border-purple-500/20 bg-purple-50/20 p-4 shadow-xs dark:border-purple-950 dark:bg-purple-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
              Study Streak
            </span>
            <span className="text-sm">🔥</span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-purple-700 dark:text-purple-300">
            {s.current} <span className="text-sm font-normal">Days</span>
          </div>
          <p className="mt-1 text-xs text-purple-700 dark:text-purple-300">
            Longest streak: {s.longest} consecutive days
          </p>
        </div>

        {/* Weekly Completion */}
        <div className="lift rounded-2xl border border-emerald-500/20 bg-emerald-50/20 p-4 shadow-xs dark:border-emerald-950 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Weekly Progress
            </span>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              Week {weekNumber(today)}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
            {fmtHours(s.doneWeek)}
          </div>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
            {s.completedWeek} items finished this week
          </p>
        </div>

        {/* Monthly Activity & Marks */}
        <div className="lift rounded-2xl border border-amber-500/20 bg-amber-50/20 p-4 shadow-xs dark:border-amber-950 dark:bg-amber-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Month & Marks
            </span>
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              {monthLabel(today)}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-amber-700 dark:text-amber-300">
            {s.marksToday !== undefined ? `${s.marksToday}/100` : "-"}
          </div>
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
            {s.completedMonth} items completed this month
          </p>
        </div>
      </div>

      <CodingStrip />

      {/* ─── 4. SUBJECT TRACKS SECTION WITH TAB FILTERS ──── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Subject Mastery Tracks
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Live tracking across DSA sheets, BigBinary Academy courses, Aptitude rotation, and
              Core CS.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(
              [
                { id: "all", label: "All Tracks" },
                { id: "dsa", label: "DSA" },
                { id: "dev", label: "Development" },
                { id: "aptitude", label: "Aptitude" },
                { id: "core", label: "Core CS" },
                { id: "career", label: "Career" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-200",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tracks Grid */}
        <div className="rise grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedStats.map((t) => {
            const isA2z = t.track.key === "striver-a2z";
            const targetLink = isA2z ? "/questions" : `/tracks/${t.track.key}`;

            return (
              <Link
                key={t.track.key}
                to={targetLink as "/questions"}
                className="lift card group flex flex-col justify-between p-4.5 hover:border-blue-500 dark:hover:border-blue-500"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-gray-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 transition-colors">
                          {t.track.label}
                        </span>
                        {t.track.badge && (
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-gray-600 dark:bg-zinc-800 dark:text-zinc-400">
                            {t.track.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-zinc-400 line-clamp-1">
                        {t.track.description}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                      {t.percent}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-500 group-hover:bg-blue-500"
                      style={{ width: `${t.percent}%` }}
                    />
                  </div>
                </div>

                {/* Bottom Counts */}
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    ✓ {t.done} done
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    ◐ {t.attempted} in-prog
                  </span>
                  <span className="text-gray-400 dark:text-zinc-500">○ {t.remaining} left</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ─── 5. PRIORITY REVISION & ATTENTION SECTION ─────── */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-zinc-200">
              Needs Immediate Attention
            </h3>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Lowest completion subjects with pending topics. Focus your extra study sessions here.
            </p>
          </div>

          <Link
            to="/reviews"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Revision Queue →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {weakest.map((t) => {
            const isA2z = t.track.key === "striver-a2z";
            const targetLink = isA2z ? "/questions" : `/tracks/${t.track.key}`;

            return (
              <Link
                key={t.track.key}
                to={targetLink as "/questions"}
                className="lift rounded-xl border border-gray-200 bg-gray-50/50 p-3.5 hover:border-blue-500 dark:border-zinc-800 dark:bg-zinc-800/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900 dark:text-zinc-100">
                    {t.track.label}
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    {t.percent}% Done
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-gray-500 dark:text-zinc-400">
                  <strong className="text-gray-800 dark:text-zinc-200 font-mono">
                    {t.remaining}
                  </strong>{" "}
                  {t.track.unit} still pending
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
